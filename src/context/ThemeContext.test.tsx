import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen }from "@/test/utils/render";
import { act } from "@testing-library/react";
import { useContext, type Context } from "react";
import ThemeProvider,{ ThemeContext } from "./ThemeContext";
type ThemeContextValue = NonNullable<typeof ThemeContext extends Context<infer T> ? T : never>;
type ThemeConsumerProps={
   readonly onMount?:(value:ThemeContextValue) => void;
};
function ThemeConsumer({onMount}: ThemeConsumerProps) : React.JSX.Element{
const ctx = useContext<ThemeContextValue|undefined>(ThemeContext as unknown as Context<ThemeContextValue | undefined>);
if( ctx === undefined ){
    throw new Error("ThemeConsumer must be rendered within ThemeProvider");
}
   onMount?.(ctx);
   return(
   <div>
   <span data-testid="theme-value">
    {ctx.theme}</span>
   <button 
      type="button"
      onClick={()=>ctx.setTheme("dark")}>
      Set Dark
    </button>
    <button 
       type="button"
       onClick={()=>ctx.setTheme("light")}>
       Set Light
    </button>
    </div>
);
}
describe("ThemeProvider", () => {
 const STORAGE_KEY = "lokestays-theme";
 let warnSpy:ReturnType<typeof vi.spyOn>;
beforeEach(()=>{
window.localStorage.clear();
document.documentElement.className="";
document.documentElement.style.colorScheme="";
warnSpy=vi.spyOn(console,"warn").mockImplementation(()=>{});
});
afterEach(()=>{
warnSpy.mockRestore();
vi.restoreAllMocks();
});
it("defaults to light theme and syncs DOM attributes when storage is empty",()=>{
render(
<ThemeProvider>
<ThemeConsumer/>
</ThemeProvider>,
);
expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
expect(document.documentElement.classList.contains("dark")).toBe(false);
expect(document.documentElement.style.colorScheme).toBe("light");
});
it("respects defaultTheme prop when storage has no valid entry",()=>{
window.localStorage.setItem(STORAGE_KEY,"invalid-theme");
render(
<ThemeProvider defaultTheme="dark">
<ThemeConsumer/>
</ThemeProvider>,
);
expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
expect(document.documentElement.classList.contains("dark")).toBe(true);
expect(document.documentElement.style.colorScheme).toBe("dark");
});
it("hydrates from localStorage using custom storageKey",()=>{
const customKey="custom-theme-key";
window.localStorage.setItem(customKey,"dark");
render(
<ThemeProvider storageKey={customKey}>
<ThemeConsumer/>
</ThemeProvider>,
);
expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
expect(document.documentElement.classList.contains("dark")).toBe(true);
expect(document.documentElement.style.colorScheme).toBe("dark");
});
it("updates state, localStorage, and DOM when setTheme is called",()=>{
render(
<ThemeProvider>
<ThemeConsumer/>
</ThemeProvider>,
);
act(()=>{
screen.getByRole("button",{name:"Set Dark"}).click();
});
expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
expect(window.localStorage.getItem(STORAGE_KEY)).toBe("dark");
expect(document.documentElement.classList.contains("dark")).toBe(true);
expect(document.documentElement.style.colorScheme).toBe("dark");
act(()=>{
screen.getByRole("button",{name:"Set Light"}).click();
});
expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
expect(window.localStorage.getItem(STORAGE_KEY)).toBe("light");
expect(document.documentElement.classList.contains("dark")).toBe(false);
expect(document.documentElement.style.colorScheme).toBe("light");
});
it("falls back gracefully when localStorage.getItem throws",()=>{
const getItemSpy=vi
.spyOn(Storage.prototype,"getItem")
.mockImplementation(()=>{
throw new DOMException("SecurityError");
});
render(
<ThemeProvider defaultTheme="dark">
<ThemeConsumer/>
</ThemeProvider>,
);
expect(getItemSpy).toHaveBeenCalledWith(STORAGE_KEY);
expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
expect(document.documentElement.classList.contains("dark")).toBe(true);
});
it("logs a warning and preserves in-memory state when localStorage.setItem throws",()=>{
const setItemSpy=vi
.spyOn(Storage.prototype,"setItem")
.mockImplementation(()=>{
throw new DOMException("QuotaExceededError");
});
render(
<ThemeProvider>
<ThemeConsumer/>
</ThemeProvider>,
);
act(()=>{
screen.getByRole("button",{name:"Set Dark"}).click();
});
expect(setItemSpy).toHaveBeenCalledWith(STORAGE_KEY,"dark");
expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
expect(document.documentElement.classList.contains("dark")).toBe(true);
expect(warnSpy).toHaveBeenCalledTimes(1);
expect(warnSpy).toHaveBeenCalledWith(
"[ThemeProvider] Failed to persist theme preference:",
expect.any(DOMException),
);
});
it("maintains referential stability of setTheme and contextValue across unrelated rerenders",()=>{
const capturedContexts:Array<ThemeContextValue>=[];
const{rerender}=render(
<ThemeProvider>
<ThemeConsumer onMount={(ctx)=>capturedContexts.push(ctx)}/>
</ThemeProvider>,
);
rerender(
<ThemeProvider>
<ThemeConsumer onMount={(ctx)=>capturedContexts.push(ctx)}/>
</ThemeProvider>,
);
const first=capturedContexts[0];
const second=capturedContexts[capturedContexts.length-1];
expect(first?.setTheme).toBe(second?.setTheme);
expect(first).toBe(second);
});
});