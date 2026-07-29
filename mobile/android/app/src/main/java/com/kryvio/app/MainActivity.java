package com.kryvio.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SecureStoragePlugin.class);
        registerPlugin(PlayBillingPlugin.class);
        registerPlugin(KryvioNetworkPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
