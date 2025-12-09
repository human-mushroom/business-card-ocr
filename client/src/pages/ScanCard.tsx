import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Camera, Upload, Loader2, CheckCircle, User, Building2, Mail, Phone, Briefcase } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

type ExtractedData = {
  id: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  title: string | null;
  company: string | null;
  imageUrl: string;
};

export default function ScanCard() {
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);

  const uploadMutation = trpc.businessCard.upload.useMutation();

  const handleFileSelect = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("画像ファイルを選択してください");
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload and process
    setIsUploading(true);
    setExtractedData(null);

    try {
      const base64 = await fileToBase64(file);
      const result = await uploadMutation.mutateAsync({
        imageBase64: base64,
        mimeType: file.type,
      });
      setExtractedData(result);
      toast.success("名刺情報を抽出しました");
    } catch (error) {
      toast.error("名刺の処理に失敗しました");
      console.error(error);
    } finally {
      setIsUploading(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data URL prefix
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleReset = () => {
    setPreview(null);
    setExtractedData(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">名刺をスキャン</h1>
        <p className="text-muted-foreground mt-1">
          名刺の写真をアップロードすると、自動で情報を抽出します
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle>画像をアップロード</CardTitle>
            <CardDescription>
              カメラで撮影するか、ファイルを選択してください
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

            {/* Preview or Upload Buttons */}
            {preview ? (
              <div className="space-y-4">
                <div className="relative aspect-[16/10] rounded-lg overflow-hidden border bg-muted">
                  <img
                    src={preview}
                    alt="プレビュー"
                    className="w-full h-full object-contain"
                  />
                  {isUploading && (
                    <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        <span className="text-sm font-medium">OCR処理中...</span>
                      </div>
                    </div>
                  )}
                </div>
                <Button
                  variant="outline"
                  onClick={handleReset}
                  className="w-full"
                  disabled={isUploading}
                >
                  別の画像を選択
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full h-32 flex flex-col gap-2"
                  onClick={() => cameraInputRef.current?.click()}
                >
                  <Camera className="w-8 h-8" />
                  <span>カメラで撮影</span>
                </Button>
                <Button
                  variant="outline"
                  className="w-full h-32 flex flex-col gap-2"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-8 h-8" />
                  <span>ファイルを選択</span>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Result Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {extractedData && <CheckCircle className="w-5 h-5 text-green-500" />}
              抽出結果
            </CardTitle>
            <CardDescription>
              {extractedData
                ? "以下の情報が抽出されました"
                : "名刺をスキャンすると結果が表示されます"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {extractedData ? (
              <div className="space-y-4">
                <div className="grid gap-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <User className="w-5 h-5 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <Label className="text-xs text-muted-foreground">名前</Label>
                      <p className="font-medium truncate">
                        {extractedData.name || "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <Building2 className="w-5 h-5 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <Label className="text-xs text-muted-foreground">会社名</Label>
                      <p className="font-medium truncate">
                        {extractedData.company || "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <Briefcase className="w-5 h-5 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <Label className="text-xs text-muted-foreground">役職</Label>
                      <p className="font-medium truncate">
                        {extractedData.title || "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <Mail className="w-5 h-5 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <Label className="text-xs text-muted-foreground">メール</Label>
                      <p className="font-medium truncate">
                        {extractedData.email || "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <Phone className="w-5 h-5 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <Label className="text-xs text-muted-foreground">電話番号</Label>
                      <p className="font-medium truncate">
                        {extractedData.phone || "-"}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={handleReset}
                  >
                    続けてスキャン
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => setLocation("/")}
                  >
                    一覧を見る
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Camera className="w-12 h-12 mb-4 opacity-50" />
                <p className="text-sm">名刺をスキャンしてください</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
