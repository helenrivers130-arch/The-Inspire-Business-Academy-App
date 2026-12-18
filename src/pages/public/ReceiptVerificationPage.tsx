import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, CircleAlert, LoaderCircle, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatPKR } from '../../lib/domain';

type VerificationResult = {
  valid: true;
  status: 'valid' | 'reversed';
  receiptNumber: string;
  studentCode: string;
  amount: number;
  paidAt: string;
  paymentMethod: string;
  installmentLabel?: string | null;
  reversedAt?: string | null;
};

export const ReceiptVerificationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const receiptNumber = searchParams.get('receipt') ?? '';
  const nonce = searchParams.get('nonce') ?? '';
  const hash = searchParams.get('hash') ?? '';
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const verify = async () => {
      setLoading(true);
      setError('');
      setResult(null);
      if (!receiptNumber || !nonce || !hash || !supabase) {
        if (active) {
          setLoading(false);
          setError('Verification details are missing or unavailable.');
        }
        return;
      }
      const { data, error: invokeError } = await supabase.functions.invoke('verify-fee-receipt', {
        body: { receiptNumber, nonce, hash },
      });
      if (!active) return;
      if (invokeError) {
        setError('Receipt verification service is temporarily unavailable. Please try again later.');
      } else if (!data?.valid) {
        setError('This receipt could not be verified. Check that the original receipt link is complete.');
      } else {
        setResult(data as VerificationResult);
      }
      setLoading(false);
    };
    void verify();
    return () => { active = false; };
  }, [receiptNumber, nonce, hash]);

  const paidAtLabel = result?.paidAt
    ? new Intl.DateTimeFormat('en-PK', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Karachi',
      }).format(new Date(result.paidAt))
    : '';

  return (
    <main className="min-h-screen bg-light-surface-container-low px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-midnight-navy text-white">
            <ShieldCheck size={25} />
          </div>
          <div>
            <p className="font-label text-label-sm uppercase tracking-widest text-light-on-surface-variant">The Inspire Business Academy</p>
            <h1 className="font-headline text-headline-md font-bold text-midnight-navy">Fee Receipt Verification</h1>
          </div>
        </div>

        <section className="rounded-2xl border border-light-outline-variant bg-white p-6 shadow-sm sm:p-8">
          {loading ? (
            <div className="flex min-h-44 flex-col items-center justify-center gap-3 text-midnight-navy">
              <LoaderCircle className="animate-spin" size={30} />
              <p className="font-body text-body-md">Checking the academy ledger…</p>
            </div>
          ) : result?.valid && result.status === 'valid' ? (
            <>
              <div className="mb-5 flex items-center gap-3 text-emerald-700">
                <CheckCircle2 size={30} />
                <div>
                  <p className="font-headline text-title-lg font-bold">Receipt verified</p>
                  <p className="font-body text-body-sm">This payment matches the academy’s signed ledger record.</p>
                </div>
              </div>
              <dl className="grid grid-cols-1 gap-4 border-t border-light-outline-variant pt-5 sm:grid-cols-2">
                <div><dt className="text-label-sm text-light-on-surface-variant">Receipt number</dt><dd className="mt-1 font-mono font-semibold text-midnight-navy">{result.receiptNumber}</dd></div>
                <div><dt className="text-label-sm text-light-on-surface-variant">Student code</dt><dd className="mt-1 font-semibold text-midnight-navy">{result.studentCode}</dd></div>
                <div><dt className="text-label-sm text-light-on-surface-variant">Amount received</dt><dd className="mt-1 text-title-lg font-bold text-midnight-navy">{formatPKR(result.amount)}</dd></div>
                <div><dt className="text-label-sm text-light-on-surface-variant">Payment date</dt><dd className="mt-1 font-semibold text-midnight-navy">{paidAtLabel}</dd></div>
                <div><dt className="text-label-sm text-light-on-surface-variant">Payment method</dt><dd className="mt-1 capitalize text-midnight-navy">{result.paymentMethod.replaceAll('_', ' ')}</dd></div>
                <div><dt className="text-label-sm text-light-on-surface-variant">Installment</dt><dd className="mt-1 text-midnight-navy">{result.installmentLabel || 'General payment'}</dd></div>
              </dl>
            </>
          ) : result?.valid && result.status === 'reversed' ? (
            <div className="flex items-start gap-3 text-danger">
              <CircleAlert size={30} />
              <div>
                <p className="font-headline text-title-lg font-bold">Receipt reversed</p>
                <p className="mt-1 font-body text-body-sm">This receipt belongs to a payment that was reversed. It is not valid proof of an outstanding payment.</p>
                <p className="mt-4 font-mono text-label-sm">{result.receiptNumber}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 text-danger">
              <CircleAlert size={30} />
              <div>
                <p className="font-headline text-title-lg font-bold">Unable to verify receipt</p>
                <p className="mt-1 font-body text-body-sm">{error || 'The supplied verification details do not match an academy receipt.'}</p>
              </div>
            </div>
          )}
        </section>
        <p className="mt-5 text-center font-body text-label-sm text-light-on-surface-variant">
          Verification confirms the receipt record only. For questions, contact The Inspire Business Academy administration.
        </p>
      </div>
    </main>
  );
};
