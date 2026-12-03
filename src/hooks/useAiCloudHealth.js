import { useEffect, useRef, useState } from "react";
import { useAuthUser } from "./useAuthUser";
import { startAiHealthMonitor } from "../services/aiHealthMonitor";

export function useAiCloudHealth(baseUrl) {
  const user = useAuthUser();
  const [status, setStatus] = useState(null);
  const monitor = useRef(null);
  useEffect(() => {
    monitor.current = startAiHealthMonitor({ baseUrl, user, onStatus: setStatus });
    return () => { monitor.current?.stop(); monitor.current = null; };
  }, [baseUrl, user]);
  return { status, retry: () => monitor.current?.retry() };
}
