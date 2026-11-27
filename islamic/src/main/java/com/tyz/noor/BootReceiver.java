package com.tyz.noor;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        Notifier.ensureChannels(c);
        Scheduler.registerStored(c);
    }
}
