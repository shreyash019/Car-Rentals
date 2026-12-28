import { configure } from "@testing-library/react";
import { beforeEach, vi } from "vitest";
import { site } from "../hooks/site";
import { goTo } from "./navigation";

vi.mock("next/navigation", () => import("./navigation"));
configure({ asyncUtilTimeout: 4000 });
beforeEach(() => goTo("/"));
// jsdom can't load another page.
site.open = goTo;
site.replace = goTo;

// jsdom has no layout, so it can't scroll.
Element.prototype.scrollIntoView ??= () => {};
