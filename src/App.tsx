import { useEffect } from "react";
import { useVault } from "./store/vault";
import { Shell } from "./ui/Shell";

export default function App() {
  const ready = useVault((s) => s.ready);
  const bootstrap = useVault((s) => s.bootstrap);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  if (!ready) {
    return (
      <div className="boot">
        <span className="brand__mark">T</span>
        <span>Thread</span>
      </div>
    );
  }
  return <Shell />;
}
