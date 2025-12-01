export async function convertPdfToImage(file: File) {
    // --- Prevent SSR execution ---
    if (typeof window === "undefined") {
        throw new Error("convertPdfToImage must run in the browser");
    }

    // Dynamically import PDF.js + Worker ONLY in browser
    const pdfjsLib = await import("pdfjs-dist/build/pdf.mjs");
    const workerSrc = await import("pdfjs-dist/build/pdf.worker.mjs?url");

    pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc.default;

    // Load PDF
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;

    // Only page 1 for now
    const page = await pdf.getPage(1);

    const viewport = page.getViewport({ scale: 3 });

    // Create canvas dynamically (browser only)
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    // Render page
    await page.render({
        canvasContext: ctx,
        viewport,
    }).promise;

    // Convert canvas → PNG Blob
    const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
    );

    if (!blob) {
        throw new Error("Unable to create PNG blob");
    }

    return {
        imageUrl: URL.createObjectURL(blob),
        file: new File(
            [blob],
            file.name.replace(/\.pdf$/i, ".png"),
            { type: "image/png" }
        ),
    };
}
