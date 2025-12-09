import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Camera, Upload, Loader2, CheckCircle, User, Building2, Plus, Calendar, Trash2, Settings } from "lucide-react";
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
    phone: string | null;
    title: string | null;
    company: string | null;
    imageUrl: string;
  };
  error?: string;
};

export default function ScanCard() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [processingCards, setProcessingCards] = useState<ProcessingCard[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [newEventDialogOpen, setNewEventDialogOpen] = useState(false);
  const [manageEventsDialogOpen, setManageEventsDialogOpen] = useState(false);
  const [deleteEventId, setDeleteEventId] = useState<number | null>(null);
  const [newEventName, setNewEventName] = useState("");

  const { data: events, refetch: refetchEvents } = trpc.event.list.useQuery();
  const uploadMutation = trpc.businessCard.upload.useMutation();
  const createEventMutation = trpc.event.create.useMutation();
  const deleteEventMutation = trpc.event.delete.useMutation();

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
          eventId: selectedEventId,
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

  const handleCreateEvent = async () => {
    if (!newEventName.trim()) {
      toast.error("イベント名を入力してください");
      return;
    }

    try {
      const result = await createEventMutation.mutateAsync({ name: newEventName.trim() });
      toast.success("イベントを作成しました");
      setNewEventDialogOpen(false);
      setNewEventName("");
      refetchEvents();
      setSelectedEventId(result.id);
    } catch (error) {
      toast.error("イベントの作成に失敗しました");
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteEventId) return;

    try {
      await deleteEventMutation.mutateAsync({ id: deleteEventId });
      toast.success("イベントを削除しました");
      setDeleteEventId(null);
      // If the deleted event was selected, reset selection
      if (selectedEventId === deleteEventId) {
        setSelectedEventId(null);
      }
      refetchEvents();
    } catch (error) {
      toast.error("イベントの削除に失敗しました");
    }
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

      {/* Event Selection */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            イベント選択
          </CardTitle>
          <CardDescription>
            名刺を取得したイベントを選択してください（任意）
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Select
              value={selectedEventId?.toString() ?? "none"}
              onValueChange={(value) =>
                setSelectedEventId(value === "none" ? null : parseInt(value))
              }
            >
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="イベントを選択" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">イベントなし</SelectItem>
                {events?.map((event) => (
                  <SelectItem key={event.id} value={event.id.toString()}>
                    {event.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setNewEventDialogOpen(true)}
              title="新規イベント作成"
            >
              <Plus className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setManageEventsDialogOpen(true)}
              title="イベント管理"
            >
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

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
                    {card.status === "completed" && (
                      <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-0.5">
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>

                  {/* Result */}
                  <div className="flex-1 min-w-0">
                    {card.status === "processing" && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        OCR処理中...
                      </div>
                    )}
                    {card.status === "completed" && card.result && (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <User className="w-3 h-3 text-muted-foreground" />
                          <span className="text-sm font-medium truncate">
                            {card.result.name || "-"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Building2 className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground truncate">
                            {card.result.company || "-"}
                          </span>
                        </div>
                      </div>
                    )}
                    {card.status === "error" && (
                      <div className="text-sm text-destructive">
                        {card.error}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* New Event Dialog */}
      <Dialog open={newEventDialogOpen} onOpenChange={setNewEventDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新規イベント作成</DialogTitle>
            <DialogDescription>
              名刺を取得したイベントの名前を入力してください
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="eventName">イベント名</Label>
            <Input
              id="eventName"
              value={newEventName}
              onChange={(e) => setNewEventName(e.target.value)}
              placeholder="例: Tech Conference 2025"
              className="mt-2"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateEvent();
              }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewEventDialogOpen(false)}>
              キャンセル
            </Button>
            <Button
              onClick={handleCreateEvent}
              disabled={createEventMutation.isPending}
            >
              {createEventMutation.isPending ? "作成中..." : "作成"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage Events Dialog */}
      <Dialog open={manageEventsDialogOpen} onOpenChange={setManageEventsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>イベント管理</DialogTitle>
            <DialogDescription>
              登録されているイベントの一覧です。不要なイベントを削除できます。
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {events && events.length > 0 ? (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {events.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card"
                  >
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{event.name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteEventId(event.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">イベントがありません</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setManageEventsDialogOpen(false)}>
              閉じる
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Event Confirmation */}
      <AlertDialog
        open={!!deleteEventId}
        onOpenChange={() => setDeleteEventId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>イベントを削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              このイベントを削除しても、関連する名刺データは削除されません。名刺のイベント情報は「イベントなし」になります。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>キャンセル</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteEvent}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteEventMutation.isPending ? "削除中..." : "削除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
