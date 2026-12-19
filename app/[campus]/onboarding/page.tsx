"use client";

import { use } from "react";
import OnboardingFlow from "@/components/OnboardingFlow";

interface OnboardingPageProps {
  params: Promise<{ campus: string }>;
}

export default function OnboardingPage({ params }: OnboardingPageProps) {
  const { campus } = use(params);
  return <OnboardingFlow campus={campus} />;
}
