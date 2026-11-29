import { Chat } from "~/app/_components/chat";
import { env } from "~/env";
import { recordedPrompt } from "~/server/replay-model";

// read the key at request time, so the page says which model is answering
export const dynamic = "force-dynamic";

export default function HomePage() {
  return <Chat live={!!env.MORPH_API_KEY} example={recordedPrompt} />;
}
