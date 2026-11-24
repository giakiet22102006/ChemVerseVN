import { redirect } from "next/navigation";

export default async function StudentExamsDetailRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const resolvedSearch = await searchParams;
  const qs = new URLSearchParams();

  for (const [key, value] of Object.entries(resolvedSearch || {})) {
    if (Array.isArray(value)) {
      value.forEach((v) => qs.append(key, v));
    } else if (typeof value === "string") {
      qs.set(key, value);
    }
  }

  const queryString = qs.toString();
  redirect(`/student/exam/${id}${queryString ? `?${queryString}` : ""}`);
}
