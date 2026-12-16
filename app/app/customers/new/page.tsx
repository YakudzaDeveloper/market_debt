"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp, api } from "@/components/app-context";
import { Topbar, Spinner } from "@/components/ui";
import { CustomerForm } from "@/components/customers";

function Inner() {
  const { t } = useApp();
  const router = useRouter();
  const id = Number(useSearchParams().get("id") || 0);
  const [init, setInit] = useState<any>(id ? null : {});
  useEffect(() => {
    if (id) api(`/api/customers/${id}`).then((r) => setInit({ ...r.customer, credit_limit: Number(r.customer.credit_limit) || 0 }));
  }, [id]);
  return (
    <>
      <Topbar title={id ? t("cust.edit") : t("cust.new")} back />
      <div className="main">
        {!init ? <Spinner /> : <CustomerForm id={id || undefined} initial={init} onSaved={(nid) => router.replace(`/app/customers/${nid}`)} />}
      </div>
    </>
  );
}
export default function Page() {
  return <Suspense fallback={<Spinner />}><Inner /></Suspense>;
}
