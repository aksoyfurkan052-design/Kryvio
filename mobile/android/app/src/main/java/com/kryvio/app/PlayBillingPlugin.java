package com.kryvio.app;

import android.app.Activity;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryProductDetailsResult;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

@CapacitorPlugin(name = "PlayBilling")
public class PlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {
    private static final List<String> PRODUCT_IDS = Arrays.asList("kryvio_pro", "kryvio_ultra");
    private final Object connectionLock = new Object();
    private final List<ConnectionTask> connectionQueue = new ArrayList<>();
    private BillingClient billingClient;
    private boolean connecting;
    private PluginCall pendingPurchaseCall;
    private String pendingProductId;

    @Override
    public void load() {
        billingClient = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    @PluginMethod
    public void getCatalog(PluginCall call) {
        withConnection(new ConnectionTask() {
            @Override
            public void run() {
                queryProductDetails(PRODUCT_IDS, (result, details) -> {
                    if (!isSuccessful(result)) {
                        rejectBilling(call, "store_unavailable", result);
                        return;
                    }
                    JSArray products = new JSArray();
                    for (ProductDetails detail : details.getProductDetailsList()) {
                        List<ProductDetails.SubscriptionOfferDetails> offers = detail.getSubscriptionOfferDetails();
                        if (offers == null) continue;
                        for (ProductDetails.SubscriptionOfferDetails offer : offers) {
                            ProductDetails.PricingPhase phase = recurringPhase(offer);
                            if (phase == null) continue;
                            JSObject product = new JSObject();
                            product.put("productId", detail.getProductId());
                            product.put("title", detail.getTitle());
                            product.put("name", detail.getName());
                            product.put("basePlanId", offer.getBasePlanId());
                            product.put("offerId", offer.getOfferId());
                            product.put("offerToken", offer.getOfferToken());
                            product.put("formattedPrice", phase.getFormattedPrice());
                            product.put("priceCurrencyCode", phase.getPriceCurrencyCode());
                            product.put("priceAmountMicros", phase.getPriceAmountMicros());
                            product.put("billingPeriod", phase.getBillingPeriod());
                            products.put(product);
                        }
                    }
                    JSObject response = new JSObject();
                    response.put("products", products);
                    response.put("responseCode", result.getResponseCode());
                    call.resolve(response);
                });
            }

            @Override
            public void fail(BillingResult result) {
                rejectBilling(call, "store_unavailable", result);
            }
        });
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        String productId = call.getString("productId");
        String basePlanId = call.getString("basePlanId");
        String offerToken = call.getString("offerToken");
        String obfuscatedAccountId = call.getString("obfuscatedAccountId");
        if (!PRODUCT_IDS.contains(productId) || !validAccountId(obfuscatedAccountId)) {
            call.reject("invalid_purchase_request");
            return;
        }
        synchronized (this) {
            if (pendingPurchaseCall != null) {
                call.reject("purchase_in_progress");
                return;
            }
        }
        withConnection(new ConnectionTask() {
            @Override
            public void run() {
                queryProductDetails(Collections.singletonList(productId), (result, queryResult) -> {
                    if (!isSuccessful(result) || queryResult.getProductDetailsList().isEmpty()) {
                        rejectBilling(call, "product_unavailable", result);
                        return;
                    }
                    ProductDetails details = queryResult.getProductDetailsList().get(0);
                    ProductDetails.SubscriptionOfferDetails selectedOffer = selectOffer(details, basePlanId, offerToken);
                    if (selectedOffer == null) {
                        call.reject("offer_unavailable");
                        return;
                    }
                    BillingFlowParams.ProductDetailsParams productParams = BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(details)
                        .setOfferToken(selectedOffer.getOfferToken())
                        .build();
                    BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                        .setProductDetailsParamsList(Collections.singletonList(productParams))
                        .setObfuscatedAccountId(obfuscatedAccountId)
                        .build();
                    Activity activity = getActivity();
                    if (activity == null) {
                        call.reject("activity_unavailable");
                        return;
                    }
                    synchronized (PlayBillingPlugin.this) {
                        pendingPurchaseCall = call;
                        pendingProductId = productId;
                    }
                    activity.runOnUiThread(() -> {
                        BillingResult launchResult = billingClient.launchBillingFlow(activity, flowParams);
                        if (!isSuccessful(launchResult)) {
                            PluginCall pending = takePendingPurchaseCall();
                            if (pending != null) rejectBilling(pending, billingErrorCode(launchResult), launchResult);
                        }
                    });
                });
            }

            @Override
            public void fail(BillingResult result) {
                rejectBilling(call, "store_unavailable", result);
            }
        });
    }

    @PluginMethod
    public void restore(PluginCall call) {
        withConnection(new ConnectionTask() {
            @Override
            public void run() {
                QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.SUBS)
                    .build();
                billingClient.queryPurchasesAsync(params, (result, purchases) -> {
                    if (!isSuccessful(result)) {
                        rejectBilling(call, "store_unavailable", result);
                        return;
                    }
                    JSObject response = new JSObject();
                    response.put("purchases", purchasesToJson(purchases));
                    response.put("responseCode", result.getResponseCode());
                    call.resolve(response);
                });
            }

            @Override
            public void fail(BillingResult result) {
                rejectBilling(call, "store_unavailable", result);
            }
        });
    }

    @Override
    public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        String expectedProductId;
        synchronized (this) {
            expectedProductId = pendingProductId;
        }
        PluginCall call = takePendingPurchaseCall();
        if (call == null) return;
        if (isSuccessful(result) && purchases != null && !purchases.isEmpty()) {
            Purchase matching = purchases.stream()
                .filter(purchase -> expectedProductId == null || purchase.getProducts().contains(expectedProductId))
                .findFirst()
                .orElse(purchases.get(0));
            JSObject response = purchaseToJson(matching);
            response.put("responseCode", result.getResponseCode());
            call.resolve(response);
            return;
        }
        JSObject response = new JSObject();
        response.put("state", result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED ? "canceled" : "failed");
        response.put("errorCode", billingErrorCode(result));
        response.put("responseCode", result.getResponseCode());
        call.resolve(response);
    }

    @Override
    protected void handleOnDestroy() {
        PluginCall call = takePendingPurchaseCall();
        if (call != null) call.reject("billing_interrupted");
        synchronized (connectionLock) {
            connectionQueue.clear();
            connecting = false;
        }
        if (billingClient != null && billingClient.isReady()) billingClient.endConnection();
    }

    private void queryProductDetails(List<String> productIds, ProductDetailsCallback callback) {
        List<QueryProductDetailsParams.Product> products = new ArrayList<>();
        for (String productId : productIds) {
            products.add(QueryProductDetailsParams.Product.newBuilder()
                .setProductId(productId)
                .setProductType(BillingClient.ProductType.SUBS)
                .build());
        }
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(products).build();
        billingClient.queryProductDetailsAsync(params, callback::complete);
    }

    private void withConnection(ConnectionTask task) {
        if (billingClient == null) {
            task.fail(errorResult(BillingClient.BillingResponseCode.ERROR, "billing_not_initialized"));
            return;
        }
        if (billingClient.isReady()) {
            task.run();
            return;
        }
        boolean shouldConnect = false;
        synchronized (connectionLock) {
            connectionQueue.add(task);
            if (!connecting) {
                connecting = true;
                shouldConnect = true;
            }
        }
        if (!shouldConnect) return;
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult result) {
                List<ConnectionTask> queued;
                synchronized (connectionLock) {
                    connecting = false;
                    queued = new ArrayList<>(connectionQueue);
                    connectionQueue.clear();
                }
                for (ConnectionTask queuedTask : queued) {
                    if (isSuccessful(result)) queuedTask.run();
                    else queuedTask.fail(result);
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // Automatic reconnection is enabled; active operations surface their own result.
            }
        });
    }

    private ProductDetails.SubscriptionOfferDetails selectOffer(ProductDetails details, String basePlanId, String offerToken) {
        List<ProductDetails.SubscriptionOfferDetails> offers = details.getSubscriptionOfferDetails();
        if (offers == null) return null;
        for (ProductDetails.SubscriptionOfferDetails offer : offers) {
            boolean tokenMatches = offerToken == null || offerToken.equals(offer.getOfferToken());
            boolean basePlanMatches = basePlanId == null || basePlanId.equals(offer.getBasePlanId());
            if (tokenMatches && basePlanMatches) return offer;
        }
        return null;
    }

    private ProductDetails.PricingPhase recurringPhase(ProductDetails.SubscriptionOfferDetails offer) {
        List<ProductDetails.PricingPhase> phases = offer.getPricingPhases().getPricingPhaseList();
        if (phases.isEmpty()) return null;
        for (int index = phases.size() - 1; index >= 0; index--) {
            ProductDetails.PricingPhase phase = phases.get(index);
            if (phase.getRecurrenceMode() == ProductDetails.RecurrenceMode.INFINITE_RECURRING) return phase;
        }
        return phases.get(phases.size() - 1);
    }

    private JSArray purchasesToJson(List<Purchase> purchases) {
        JSArray result = new JSArray();
        for (Purchase purchase : purchases) result.put(purchaseToJson(purchase));
        return result;
    }

    private JSObject purchaseToJson(Purchase purchase) {
        JSObject result = new JSObject();
        result.put("purchaseToken", purchase.getPurchaseToken());
        result.put("products", new JSArray(purchase.getProducts()));
        result.put("state", purchaseState(purchase.getPurchaseState()));
        result.put("acknowledged", purchase.isAcknowledged());
        result.put("purchaseTime", purchase.getPurchaseTime());
        result.put("orderId", purchase.getOrderId());
        return result;
    }

    private synchronized PluginCall takePendingPurchaseCall() {
        PluginCall call = pendingPurchaseCall;
        pendingPurchaseCall = null;
        pendingProductId = null;
        return call;
    }

    private boolean validAccountId(String value) {
        return value != null && value.matches("[a-f0-9]{64}");
    }

    private boolean isSuccessful(BillingResult result) {
        return result.getResponseCode() == BillingClient.BillingResponseCode.OK;
    }

    private String purchaseState(int state) {
        if (state == Purchase.PurchaseState.PURCHASED) return "purchased";
        if (state == Purchase.PurchaseState.PENDING) return "pending";
        return "unspecified";
    }

    private void rejectBilling(PluginCall call, String code, BillingResult result) {
        call.reject(code, result.getDebugMessage(), null, responseData(result));
    }

    private JSObject responseData(BillingResult result) {
        JSObject data = new JSObject();
        data.put("responseCode", result.getResponseCode());
        data.put("errorCode", billingErrorCode(result));
        return data;
    }

    private String billingErrorCode(BillingResult result) {
        switch (result.getResponseCode()) {
            case BillingClient.BillingResponseCode.USER_CANCELED: return "canceled";
            case BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED: return "already_owned";
            case BillingClient.BillingResponseCode.ITEM_UNAVAILABLE: return "product_unavailable";
            case BillingClient.BillingResponseCode.BILLING_UNAVAILABLE: return "billing_unavailable";
            case BillingClient.BillingResponseCode.SERVICE_DISCONNECTED:
            case BillingClient.BillingResponseCode.SERVICE_UNAVAILABLE: return "store_unavailable";
            case BillingClient.BillingResponseCode.NETWORK_ERROR: return "network_error";
            default: return "billing_failed";
        }
    }

    private BillingResult errorResult(int code, String message) {
        return BillingResult.newBuilder().setResponseCode(code).setDebugMessage(message).build();
    }

    private interface ConnectionTask {
        void run();
        void fail(BillingResult result);
    }

    private interface ProductDetailsCallback {
        void complete(BillingResult result, QueryProductDetailsResult details);
    }
}
