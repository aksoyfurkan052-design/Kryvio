import type { Metadata } from "next"
import { DemoExperience } from "@/components/demo/DemoExperience"

export const metadata: Metadata = {
  title: "60-Second Product Demo",
  description: "Experience Kryvio's Daily Decision, Food Scan, and focused workout flow without an account.",
}

export default function DemoPage() {
  return <DemoExperience />
}
