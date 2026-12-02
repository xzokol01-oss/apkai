// Local bridge between the Phone Agent app and Claude Code running in Termux.
// Listens on 127.0.0.1 only and requires a token on every request.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');

const HOME = process.env.HOME || '/data/data/com.termux/files/home';
const PREFIX = process.env.PREFIX || '/data/data/com.termux/files/usr';
const PORT = Number(process.env.PHONE_BRIDGE_PORT || 8765);
const WORKDIR = path.join(HOME, 'phone-harness');
const TOKEN_FILE = path.join(HOME, '.phone-bridge-token');
const DEFAULT_MODEL = 'claude-sonnet-5-5';
const MARKER = '<!-- phone-agent -->';

// Token comes from argv (app launch) or the saved file.
let token = process.argv[2] || '';
if (!token) {
	try { token = fs.readFileSync(TOKEN_FILE, 'utf8').trim(); } catch (e) {}
}
if (!token) {
	token = require('crypto').randomBytes(12).toString('hex');
}
fs.writeFileSync(TOKEN_FILE, token, { mode: 0o600 });

const env = Object.assign({}, process.env, {
	PATH: [path.join(HOME, '.local/bin'), path.join(PREFIX, 'bin'), process.env.PATH || ''].join(':'),
});

let run = null;
let runId = 0;

// Make sure Claude knows about phone-harness and answers in Arabic.
function ensureClaudeMd(done) {
	const file = path.join(WORKDIR, 'CLAUDE.md');
	let current = '';
	try { current = fs.readFileSync(file, 'utf8'); } catch (e) {}
	if (current.includes(MARKER)) return done();
	execFile('phone-harness', ['skill'], { env, cwd: WORKDIR, maxBuffer: 4 << 20 }, (err, stdout) => {
		const note = [
			MARKER,
			'# Phone Agent',
			'- The user talks to you from an Android app, usually in Arabic. Reply in the user\'s language, short and clear.',
			'- You control the user\'s own Android phone with `phone-harness` (see the skill text below). Do the task directly instead of asking for confirmation, unless it would spend money, delete data, or send a message to someone.',
			'- The Phone Agent app is in the foreground when a task starts; open the target app first.',
			'',
		].join('\n');
		fs.writeFileSync(file, note + '\n' + (err ? current : stdout));
		done();
	});
}

function send(res, code, obj) {
	res.writeHead(code, {
		'Content-Type': 'application/json; charset=utf-8',
		'Access-Control-Allow-Origin': '*',
		'Access-Control-Allow-Headers': 'Content-Type, X-Token',
		'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
	});
	res.end(JSON.stringify(obj));
}

function readBody(req) {
	return new Promise((resolve) => {
		let data = '';
		req.on('data', (c) => { data += c; if (data.length > 1e6) req.destroy(); });
		req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch (e) { resolve({}); } });
	});
}

function startRun(prompt, cont, model) {
	runId += 1;
	const current = { id: runId, events: [], done: false };
	run = current;
	const args = ['-p', prompt, '--output-format', 'stream-json', '--verbose', '--dangerously-skip-permissions'];
	if (cont) args.push('--continue');
	const childEnv = Object.assign({}, env, { ANTHROPIC_MODEL: model || process.env.ANTHROPIC_MODEL || DEFAULT_MODEL });

	ensureClaudeMd(() => {
		if (run !== current || current.done) return;
		let child;
		try {
			child = spawn('claude', args, { cwd: WORKDIR, env: childEnv });
		} catch (e) {
			current.events.push({ type: 'bridge_error', message: String(e) });
			current.done = true;
			return;
		}
		current.child = child;
		let buffer = '';
		child.stdout.on('data', (chunk) => {
			buffer += chunk.toString('utf8');
			let i;
			while ((i = buffer.indexOf('\n')) >= 0) {
				const line = buffer.slice(0, i).trim();
				buffer = buffer.slice(i + 1);
				if (!line) continue;
				try { current.events.push(JSON.parse(line)); } catch (e) { current.events.push({ type: 'raw', text: line }); }
			}
		});
		child.stderr.on('data', (chunk) => current.events.push({ type: 'stderr', text: chunk.toString('utf8') }));
		child.on('error', (e) => {
			current.events.push({ type: 'bridge_error', message: e.code === 'ENOENT' ? 'claude غير مثبت في Termux' : String(e) });
			current.done = true;
		});
		child.on('close', (code) => {
			if (buffer.trim()) current.events.push({ type: 'raw', text: buffer.trim() });
			current.events.push({ type: 'exit', code });
			current.done = true;
		});
	});
	return current.id;
}

const server = http.createServer(async (req, res) => {
	if (req.method === 'OPTIONS') return send(res, 204, {});
	const url = new URL(req.url, 'http://127.0.0.1');

	if (url.pathname === '/health') return send(res, 200, { ok: true, version: 1 });
	if (req.headers['x-token'] !== token) return send(res, 401, { error: 'bad token' });

	if (url.pathname === '/chat' && req.method === 'POST') {
		const body = await readBody(req);
		if (!body.prompt) return send(res, 400, { error: 'empty prompt' });
		if (run && !run.done) return send(res, 409, { error: 'busy' });
		return send(res, 200, { id: startRun(String(body.prompt), !!body.cont, body.model) });
	}

	if (url.pathname === '/poll') {
		const id = Number(url.searchParams.get('id'));
		const from = Number(url.searchParams.get('from') || 0);
		if (!run || run.id !== id) return send(res, 404, { error: 'no such run' });
		return send(res, 200, { events: run.events.slice(from), next: run.events.length, done: run.done });
	}

	if (url.pathname === '/stop' && req.method === 'POST') {
		if (run && run.child && !run.done) run.child.kill('SIGTERM');
		return send(res, 200, { ok: true });
	}

	if (url.pathname === '/adb' && req.method === 'POST') {
		const body = await readBody(req);
		const port = String(body.port || '').replace(/\D/g, '');
		const args = port ? ['connect', 'localhost:' + port] : ['devices'];
		return execFile('adb', args, { env, timeout: 15000 }, (err, stdout, stderr) => {
			send(res, 200, { ok: !err, output: (stdout + stderr).trim() });
		});
	}

	if (url.pathname === '/doctor') {
		return execFile('phone-harness', ['doctor'], { env, cwd: WORKDIR, timeout: 30000 }, (err, stdout, stderr) => {
			send(res, 200, { ok: !err, output: (stdout + stderr).trim() });
		});
	}

	send(res, 404, { error: 'not found' });
});

server.on('error', (e) => {
	console.error(e.code === 'EADDRINUSE' ? 'المنفذ ' + PORT + ' مستخدم. الجسر شغال من قبل.' : e);
	process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
	console.log('Phone Agent bridge on 127.0.0.1:' + PORT);
	console.log('Token: ' + token);
});
