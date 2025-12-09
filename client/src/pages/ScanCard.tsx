import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Camera, Upload, Loader2, CheckCircle, User, Building2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

type ProcessingCard = {
  id: string;
  preview: string;
  status: "processing" | "completed" | "error";
  result?: {
    id: number;
    name: string | null;
    email: string | null;
    mobile: string | null;
    phone: string | null;
    title: string | null;
    company: string | null;
    department: string | null;
    imageUrl: string;
  };
  error?: string;
};

export default function ScanCard() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [processingCards, setProcessingCards] = useState<ProcessingCard[]>([]);

  const uploadMutation = trpc.businessCard.upload.useMutation();

  const handleFileSelect = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("画像ファイルを選択してください");
      return;
    }

    // Create a unique ID for this processing card
    const cardId = `card-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Read file as data URL for preview
    const reader = new FileReader();
    reader.onload = async (e) => {
      const preview = e.target?.result as string;

      // Add to processing list immediately
      setProcessingCards((prev) => [
        {
          id: cardId,
          preview,
          status: "processing",
        },
        ...prev,
      ]);

      // Start OCR processing in background
      try {
        const base64 = preview.split(",")[1];
        const result = await uploadMutation.mutateAsync({
          imageBase64: base64,
          mimeType: file.type,
        });

        // Update the card with result
        setProcessingCards((prev) =>
          prev.map((card) =>
            card.id === cardId
              ? { ...card, status: "completed", result }
              : card
          )
        );
        toast.success("名刺情報を抽出しました");
      } catch (error) {
        setProcessingCards((prev) =>
          prev.map((card) =>
            card.id === cardId
              ? { ...card, status: "error", error: "OCR処理に失敗しました" }
              : card
          )
        );
        toast.error("名刺の処理に失敗しました");
      }
    };
    reader.readAsDataURL(file);

    // Reset file input to allow selecting the same file again
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const clearCompleted = () => {
    setProcessingCards((prev) => prev.filter((card) => card.status === "processing"));
  };

  const completedCount = processingCards.filter((c) => c.status === "completed").length;
  const processingCount = processingCards.filter((c) => c.status === "processing").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">名刺をスキャン</h1>
        <p className="text-muted-foreground mt-1">
          名刺の写真をアップロードすると、自動で情報を抽出します
        </p>
      </div>

      {/* Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle>画像をアップロード</CardTitle>
          <CardDescription>
            カメラで撮影するか、ファイルを選択してください。OCR処理中でも続けてスキャンできます。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Hidden file inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelect(file);
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelect(file);
            }}
          />

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="h-24 flex flex-col gap-2"
              onClick={() => cameraInputRef.current?.click()}
            >
              <Camera className="w-6 h-6" />
              <span>カメラで撮影</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 flex flex-col gap-2"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-6 h-6" />
              <span>ファイルを選択</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Processing Queue */}
      {processingCards.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                処理状況
                {processingCount > 0 && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    ({processingCount}件処理中)
                  </span>
                )}
              </CardTitle>
              {completedCount > 0 && (
                <Button variant="ghost" size="sm" onClick={clearCompleted}>
                  完了をクリア
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {processingCards.map((card) => (
                <div
                  key={card.id}
                  className="flex gap-4 p-3 rounded-lg border bg-card"
                >
                  {/* Preview Image */}
                  <div className="relative w-20 h-12 shrink-0">
                    <img
                      src={card.preview}
                      alt="プレビュー"
                      className="w-full h-full object-cover rounded"
                    />
                    {card.status === "processing" && (
                      <div className="absolute inset-0 bg-background/60 flex items-center justify-center rounded">
                        <Loader2 className="w-4 h-4 animate-spin" />
                      </div>
                    )}
                  </div>

                  {/* Status and Info */}
                  <div className="flex-1 min-w-0">
                    {card.status === "processing" && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-sm">OCR処理中...</span>
                      </div>
                    )}
                    {card.status === "completed" && card.result && (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-green-600">
                          <CheckCircle className="w-4 h-4" />
                          <span className="text-sm font-medium">完了</span>
                        </div>
                        <div className="text-sm space-y-0.5">
                          {card.result.name && (
                            <div className="flex items-center gap-1.5 text-foreground">
                              <User className="w-3 h-3" />
                              <span className="truncate">{card.result.name}</span>
                            </div>
                          )}
                          {card.result.company && (
                            <div className="flex items-center gap-1.5 text-muted-foreground">
                              <Building2 className="w-3 h-3" />
                              <span className="truncate">{card.result.company}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    {card.status === "error" && (
                      <div className="text-sm text-destructive">
                        {card.error || "エラーが発生しました"}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
