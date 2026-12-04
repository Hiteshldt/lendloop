import { ToolForm } from "@/components/tools/tool-form";
import { PageHeader } from "@/components/ui/states";

export const metadata = { title: "List a tool" };

export default function NewListingPage() {
  return (
    <>
      <PageHeader title="List a tool" />
      <ToolForm />
    </>
  );
}
