import { MessageCircle } from "lucide-react";
import { Page, PageHead } from "@/components/console/kit";
import { AssistantChat } from "@/components/assistant/AssistantChat";
import { BRAND } from "@/lib/brand";

export default function Assistant() {
  return (
    <Page>
      <PageHead
        eyebrow="Assistant"
        icon={MessageCircle}
        title={`Ask ${BRAND}`}
        sub="What needs someone now, any patient or room, the night in one message for handover, and how the cameras keep patients private. It answers from the ward's own data."
      />
      <AssistantChat autoFocus />
    </Page>
  );
}
