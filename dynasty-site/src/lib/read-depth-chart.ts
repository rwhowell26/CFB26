/** Read the words off depth-chart pictures in the browser. */
export async function readDepthChartPictures(files: Blob[]): Promise<string> {
  const { createWorker, PSM } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, { langPath: "/tessdata" });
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
