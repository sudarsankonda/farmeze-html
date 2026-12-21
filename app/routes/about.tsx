import { useEffect } from "react";
import { useNavigate } from "react-router";

export function meta() {
  return [{ title: "About FarmEZE", name: "robots", content: "noindex" }];
}

export default function AboutCompatibilityRoute() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate("/#about-farmeze", { replace: true });
  }, [navigate]);

  return null;
}
