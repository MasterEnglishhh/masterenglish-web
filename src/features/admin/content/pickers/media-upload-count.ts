"use client";

import { createContext, type Dispatch, type SetStateAction } from "react";

export const MediaUploadCountContext = createContext<Dispatch<
  SetStateAction<number>
> | null>(null);
