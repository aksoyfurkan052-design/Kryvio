-- V47 follow-up: service APIs need CRUD, not schema-adjacent table privileges.

revoke all on table
  public.personal_baselines,
  public.recommendations,
  public.plan_adjustments,
  public.weekly_reviews,
  public.billing_purchase_events
from service_role;

grant select, insert, update, delete on table
  public.personal_baselines,
  public.recommendations,
  public.plan_adjustments,
  public.weekly_reviews,
  public.billing_purchase_events
to service_role;
