"use client";

import React from "react";
import type { DashboardApi } from "./api.ts";
import { EmptyPanel } from "./states.tsx";

export function RoomPhotosPanel({ api: _api }: { api: DashboardApi }) {
  return <EmptyPanel message="Room photos are managed from the Rooms editor and Media Library." />;
}
