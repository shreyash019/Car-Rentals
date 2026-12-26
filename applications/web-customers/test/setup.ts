import { configure } from "@testing-library/react";
import { beforeEach, vi } from "vitest";
import { goTo } from "./navigation";

vi.mock("next/navigation", () => import("./navigation"));
configure({ asyncUtilTimeout: 4000 });
beforeEach(() => goTo("/"));
