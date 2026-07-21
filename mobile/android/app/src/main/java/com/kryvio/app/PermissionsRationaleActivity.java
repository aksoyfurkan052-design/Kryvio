package com.kryvio.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

public class PermissionsRationaleActivity extends Activity {
  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://kryvio-v24-adaptive-i18n.vercel.app/datenschutz")));
    finish();
  }
}
