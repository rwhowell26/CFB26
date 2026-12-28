/**
 * Read the words off depth-chart pictures in the browser.
 * The engine and the language file stay on this app. A blob worker does not
 * send the sign-in cookie, so the live app was returning the sign-in page
 * instead of the language file and the read failed before it saw the picture.
 */
export async function readDepthChartPictures(files: Blob[]): Promise<string> {
  const { createWorker, PSM } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    workerPath: "/tesseract/worker.min.js",
    corePath: "/tesseract/tesseract-core-lstm.wasm.js",
    langPath: "/tessdata",
    workerBlobURL: false,
    cacheMethod: "none",
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    const parts: string[] = [];
    for (const file of files) {
      const result = await worker.recognize(file);
      parts.push(result.data.text);
    }
    return parts.join("\n");
  } finally {
    await worker.terminate();
  }
}
