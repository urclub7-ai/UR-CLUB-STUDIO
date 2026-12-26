import { isGameHubAuthenticated } from "@/lib/game-hub-auth";
import { loadCustomPhotos, loadGamePrompts } from "@/lib/game-hub-storage";
import GameHubLockScreen from "@/components/game-hub/GameHubLockScreen";
import GameHubWorkspace from "@/components/game-hub/GameHubWorkspace";

export const dynamic = "force-dynamic";

export default async function GameHubPage() {
  const authenticated = await isGameHubAuthenticated();

  if (!authenticated) {
    return <GameHubLockScreen />;
  }

  const [{ prompts, storageMode }, { photos }] = await Promise.all([
    loadGamePrompts(),
    loadCustomPhotos(),
  ]);

  return (
    <GameHubWorkspace
      initialPrompts={prompts}
      initialCustomPhotos={photos}
      initialStorageMode={storageMode}
    />
  );
}
