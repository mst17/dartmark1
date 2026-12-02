"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getPagination, paginationQuery } from "@/lib/pagination";

export default function CatalogueBackLink({ total }: { total: number }) {
  const params = useSearchParams();
  const { page, pageSize } = getPagination(params, total);
  const href = params.has("page") || params.has("pageSize") ? `/${paginationQuery(page, pageSize)}` : "/";
  return <Link href={href}>← Înapoi la catalog</Link>;
}
