import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Edit2, Trash2, Building2, Mail, Phone, User, Briefcase, UserCircle, Calendar, FileText, Filter, X, ZoomIn } from "lucide-react";
import { useState, useMemo } from "react";
import { toast } from "sonner";

type BusinessCard = {
  id: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  title: string | null;
  company: string | null;
  notes: string | null;
  eventId: number | null;
  eventName: string | null;
  imageUrl: string | null;
  createdByName?: string | null;
  createdByEmail?: string | null;
};

export default function CardList() {
  const { data: cards, isLoading, refetch } = trpc.businessCard.list.useQuery();
  const { data: events } = trpc.event.list.useQuery();
  const updateMutation = trpc.businessCard.update.useMutation();
  const deleteMutation = trpc.businessCard.delete.useMutation();

  const [editingCard, setEditingCard] = useState<BusinessCard | null>(null);
  const [deleteCardId, setDeleteCardId] = useState<number | null>(null);
  const [filterEventId, setFilterEventId] = useState<string>("all");
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    title: "",
    company: "",
    notes: "",
    eventId: null as number | null,
  });

  // Filter cards based on selected event
  const filteredCards = useMemo(() => {
    if (!cards) return [];
    if (filterEventId === "all") return cards;
    if (filterEventId === "none") return cards.filter((card) => !card.eventId);
    const eventId = parseInt(filterEventId);
    return cards.filter((card) => card.eventId === eventId);
  }, [cards, filterEventId]);

  const handleEdit = (card: BusinessCard) => {
    setEditingCard(card);
    setEditForm({
      name: card.name || "",
      email: card.email || "",
      phone: card.phone || "",
      title: card.title || "",
      company: card.company || "",
      notes: card.notes || "",
      eventId: card.eventId,
    });
  };

  const handleSaveEdit = async () => {
    if (!editingCard) return;

    try {
      await updateMutation.mutateAsync({
        id: editingCard.id,
        name: editForm.name || null,
        email: editForm.email || null,
        phone: editForm.phone || null,
        title: editForm.title || null,
        company: editForm.company || null,
        notes: editForm.notes || null,
        eventId: editForm.eventId,
      });
      toast.success("名刺情報を更新しました");
      setEditingCard(null);
      refetch();
    } catch (error) {
      toast.error("更新に失敗しました");
    }
  };

  const handleDelete = async () => {
    if (!deleteCardId) return;

    try {
      await deleteMutation.mutateAsync({ id: deleteCardId });
      toast.success("名刺を削除しました");
      setDeleteCardId(null);
      refetch();
    } catch (error) {
      toast.error("削除に失敗しました");
    }
  };

  // Handle inline event change
  const handleInlineEventChange = async (cardId: number, newEventId: string) => {
    const eventId = newEventId === "none" ? null : parseInt(newEventId);
    
    try {
      await updateMutation.mutateAsync({
        id: cardId,
        eventId: eventId,
      });
      toast.success("イベントを更新しました");
      refetch();
    } catch (error) {
      toast.error("イベントの更新に失敗しました");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
        </div>
        <Card>
          <CardContent className="p-0">
            <div className="space-y-4 p-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">名刺一覧</h1>
        <span className="text-sm text-muted-foreground">
          {filteredCards.length} 件
          {filterEventId !== "all" && cards && ` / 全${cards.length}件`}
        </span>
      </div>

      {/* Event Filter */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center gap-3">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Label className="text-sm font-medium">イベントで絞り込み:</Label>
            <Select
              value={filterEventId}
              onValueChange={setFilterEventId}
            >
              <SelectTrigger className="w-[250px]">
                <SelectValue placeholder="すべてのイベント" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">すべて表示</SelectItem>
                <SelectItem value="none">イベントなし</SelectItem>
                {events?.map((event) => (
                  <SelectItem key={event.id} value={event.id.toString()}>
                    {event.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {filterEventId !== "all" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilterEventId("all")}
              >
                クリア
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {filteredCards.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <ScrollArea className="w-full">
              <div className="min-w-[1400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead style={{ width: "80px", minWidth: "80px" }}>画像</TableHead>
                      <TableHead style={{ width: "120px", minWidth: "120px" }}>名前</TableHead>
                      <TableHead style={{ width: "150px", minWidth: "150px" }}>会社名</TableHead>
                      <TableHead style={{ width: "120px", minWidth: "120px" }}>役職</TableHead>
                      <TableHead style={{ width: "180px", minWidth: "180px" }}>メール</TableHead>
                      <TableHead style={{ width: "130px", minWidth: "130px" }}>電話番号</TableHead>
                      <TableHead style={{ width: "180px", minWidth: "180px" }}>イベント</TableHead>
                      <TableHead style={{ width: "150px", minWidth: "150px" }}>備考</TableHead>
                      <TableHead style={{ width: "120px", minWidth: "120px" }}>追加者</TableHead>
                      <TableHead style={{ width: "100px", minWidth: "100px" }}>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCards.map((card) => (
                      <TableRow key={card.id}>
                        <TableCell style={{ width: "80px", minWidth: "80px" }}>
                          {card.imageUrl ? (
                            <button
                              onClick={() => setPreviewImage({ url: card.imageUrl!, name: card.name || "名刺" })}
                              className="relative group cursor-pointer"
                            >
                              <img
                                src={card.imageUrl}
                                alt="名刺"
                                className="w-16 h-10 object-cover rounded border transition-opacity group-hover:opacity-75"
                              />
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <ZoomIn className="w-4 h-4 text-white drop-shadow-lg" />
                              </div>
                            </button>
                          ) : (
                            <div className="w-16 h-10 bg-muted rounded flex items-center justify-center">
                              <User className="w-4 h-4 text-muted-foreground" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell style={{ width: "120px", minWidth: "120px" }} className="font-medium">
                          <span className="truncate block max-w-[100px]">{card.name || "-"}</span>
                        </TableCell>
                        <TableCell style={{ width: "150px", minWidth: "150px" }}>
                          <span className="truncate block max-w-[130px]">{card.company || "-"}</span>
                        </TableCell>
                        <TableCell style={{ width: "120px", minWidth: "120px" }}>
                          <span className="truncate block max-w-[100px]">{card.title || "-"}</span>
                        </TableCell>
                        <TableCell style={{ width: "180px", minWidth: "180px" }}>
                          {card.email ? (
                            <a
                              href={`mailto:${card.email}`}
                              className="text-primary hover:underline truncate block max-w-[160px]"
                            >
                              {card.email}
                            </a>
                          ) : (
                            "-"
                          )}
                        </TableCell>
                        <TableCell style={{ width: "130px", minWidth: "130px" }}>
                          {card.phone ? (
                            <a
                              href={`tel:${card.phone}`}
                              className="text-primary hover:underline truncate block max-w-[110px]"
                            >
                              {card.phone}
                            </a>
                          ) : (
                            "-"
                          )}
                        </TableCell>
                        <TableCell style={{ width: "180px", minWidth: "180px" }}>
                          <Select
                            value={card.eventId?.toString() ?? "none"}
                            onValueChange={(value) => handleInlineEventChange(card.id, value)}
                          >
                            <SelectTrigger className="h-8 text-xs">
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
                        </TableCell>
                        <TableCell style={{ width: "150px", minWidth: "150px" }}>
                          {card.notes ? (
                            <div className="flex items-center gap-1">
                              <FileText className="w-3 h-3 text-muted-foreground shrink-0" />
                              <span className="truncate block max-w-[120px] text-sm">
                                {card.notes}
                              </span>
                            </div>
                          ) : (
                            "-"
                          )}
                        </TableCell>
                        <TableCell style={{ width: "120px", minWidth: "120px" }}>
                          <div className="flex items-center gap-2">
                            <UserCircle className="w-4 h-4 text-muted-foreground shrink-0" />
                            <span className="truncate block max-w-[80px] text-sm">
                              {card.createdByName || card.createdByEmail || "-"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell style={{ width: "100px", minWidth: "100px" }}>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(card)}
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteCardId(card.id)}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <User className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">
              {filterEventId !== "all" ? "該当する名刺がありません" : "名刺がありません"}
            </h3>
            <p className="text-sm text-muted-foreground text-center">
              {filterEventId !== "all"
                ? "フィルターを変更するか、「名刺をスキャン」から名刺を追加してください"
                : "「名刺をスキャン」から名刺を追加してください"}
            </p>
            {filterEventId !== "all" && (
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => setFilterEventId("all")}
              >
                フィルターをクリア
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingCard} onOpenChange={() => setEditingCard(null)}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>名刺情報を編集</DialogTitle>
            <DialogDescription>
              名刺の情報を編集できます
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name" className="flex items-center gap-2">
                <User className="w-4 h-4" /> 名前
              </Label>
              <Input
                id="name"
                value={editForm.name}
                onChange={(e) =>
                  setEditForm({ ...editForm, name: e.target.value })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="company" className="flex items-center gap-2">
                <Building2 className="w-4 h-4" /> 会社名
              </Label>
              <Input
                id="company"
                value={editForm.company}
                onChange={(e) =>
                  setEditForm({ ...editForm, company: e.target.value })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="title" className="flex items-center gap-2">
                <Briefcase className="w-4 h-4" /> 役職
              </Label>
              <Input
                id="title"
                value={editForm.title}
                onChange={(e) =>
                  setEditForm({ ...editForm, title: e.target.value })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="w-4 h-4" /> メールアドレス
              </Label>
              <Input
                id="email"
                type="email"
                value={editForm.email}
                onChange={(e) =>
                  setEditForm({ ...editForm, email: e.target.value })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone" className="flex items-center gap-2">
                <Phone className="w-4 h-4" /> 電話番号
              </Label>
              <Input
                id="phone"
                value={editForm.phone}
                onChange={(e) =>
                  setEditForm({ ...editForm, phone: e.target.value })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="event" className="flex items-center gap-2">
                <Calendar className="w-4 h-4" /> イベント
              </Label>
              <Select
                value={editForm.eventId?.toString() ?? "none"}
                onValueChange={(value) =>
                  setEditForm({
                    ...editForm,
                    eventId: value === "none" ? null : parseInt(value),
                  })
                }
              >
                <SelectTrigger>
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
            </div>
            <div className="grid gap-2">
              <Label htmlFor="notes" className="flex items-center gap-2">
                <FileText className="w-4 h-4" /> 備考
              </Label>
              <Textarea
                id="notes"
                value={editForm.notes}
                onChange={(e) =>
                  setEditForm({ ...editForm, notes: e.target.value })
                }
                placeholder="メモや備考を入力"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingCard(null)}>
              キャンセル
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "保存中..." : "保存"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteCardId}
        onOpenChange={() => setDeleteCardId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>名刺を削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              この操作は取り消せません。名刺のデータは完全に削除されます。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>キャンセル</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "削除中..." : "削除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Image Preview Modal */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="sm:max-w-[90vw] md:max-w-[80vw] lg:max-w-[70vw] max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="flex items-center justify-between">
              <span>{previewImage?.name || "名刺"}</span>
            </DialogTitle>
          </DialogHeader>
          <div className="p-4 pt-2 flex items-center justify-center bg-muted/30">
            {previewImage && (
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-lg"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
