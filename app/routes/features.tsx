import { useEffect } from "react";
import { useNavigate } from "react-router";

export function meta() {
  return [{ title: "FarmEZE Features", name: "robots", content: "noindex" }];
}

export default function FeaturesCompatibilityRoute() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate("/#farm-eze-features", { replace: true });
  }, [navigate]);

  return null;
}
