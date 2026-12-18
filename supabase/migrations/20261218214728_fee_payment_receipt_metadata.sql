alter table public.fee_payments
  add column if not exists verification_nonce text,
  add column if not exists installment_label text,
  add column if not exists reversed_by uuid references public.profiles(id),
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists fee_payments_verification_nonce_uidx
  on public.fee_payments(verification_nonce)
  where verification_nonce is not null;
