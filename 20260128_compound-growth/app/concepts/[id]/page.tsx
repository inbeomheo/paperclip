"use client";

import { use } from "react";
import { ConceptDetail } from "@/components/concepts";

interface Props {
  params: Promise<{ id: string }>;
}

export default function ConceptDetailPage({ params }: Props) {
  const { id } = use(params);

  return <ConceptDetail conceptId={id} />;
}
