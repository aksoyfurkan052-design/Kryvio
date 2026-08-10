-- Local additive draft. Remote application requires separate owner approval.
begin;

create index if not exists kryvio_knowledge_user_scope_retrieval_idx
  on public.kryvio_knowledge_entries (
    user_id,
    environment_key,
    domain,
    status,
    reviewer_state,
    visibility,
    reviewed_at desc
  );

commit;
