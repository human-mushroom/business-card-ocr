import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Edit, Trash2, Loader2, CreditCard, Filter, X, ZoomIn } from "lucide-react";
import { useState, useMemo } from "react";
import { toast } from "sonner";

type BusinessCard = {
  id: number;
  name: string | null;
  email: string | null;
  companyWebsite: string | null;
  companyAddress: string | null;
  company: string | null;
  mobile: string | null;
  title: string | null;
  department: string | null;
  phone: string | null;
  leadsResource: number | null;
  leadsResourceName: string | null;
  contactPerson: string | null;
  industry: string | null;
  currentStatus: string | null;
  concerns: string | null;
  lastFollowUpDate: Date | null;
  nextFollowUpDate: Date | null;
  meetingNotes: string | null;
  imageUrl: string | null;
  imageKey: string | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export default function CardList() {
  const [editingCard, setEditingCard] = useState<BusinessCard | null>(null);
  const [deleteCardId, setDeleteCardId] = useState<number | null>(null);
  const [filterEventId, setFilterEventId] = useState<string>("all");
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const { data: cards, isLoading, refetch } = trpc.businessCard.list.useQuery();
  const { data: events } = trpc.event.list.useQuery();
  const updateMutation = trpc.businessCard.update.useMutation();
  const deleteMutation = trpc.businessCard.delete.useMutation();

  // Filter cards by event
  const filteredCards = useMemo(() => {
    if (!cards) return [];
    if (filterEventId === "all") return cards;
    if (filterEventId === "none") return cards.filter(c => !c.leadsResource);
    return cards.filter(c => c.leadsResource?.toString() === filterEventId);
  }, [cards, filterEventId]);

  const handleEdit = (card: BusinessCard) => {
    setEditingCard({ ...card });
  };

  const handleSaveEdit = async () => {
    if (!editingCard) return;

    try {
      await updateMutation.mutateAsync({
        id: editingCard.id,
        name: editingCard.name,
        email: editingCard.email,
        companyWebsite: editingCard.companyWebsite,
        companyAddress: editingCard.companyAddress,
        company: editingCard.company,
        mobile: editingCard.mobile,
        title: editingCard.title,
        department: editingCard.department,
        phone: editingCard.phone,
        leadsResource: editingCard.leadsResource,
        contactPerson: editingCard.contactPerson,
        industry: editingCard.industry,
        currentStatus: editingCard.currentStatus,
        concerns: editingCard.concerns,
        lastFollowUpDate: editingCard.lastFollowUpDate ? new Date(editingCard.lastFollowUpDate).toISOString().split('T')[0] : null,
        nextFollowUpDate: editingCard.nextFollowUpDate ? new Date(editingCard.nextFollowUpDate).toISOString().split('T')[0] : null,
        meetingNotes: editingCard.meetingNotes,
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

  const handleInlineEventChange = async (cardId: number, eventId: number | null) => {
    try {
      await updateMutation.mutateAsync({
        id: cardId,
        leadsResource: eventId,
      });
      toast.success("Leads Resourceを更新しました");
      refetch();
    } catch (error) {
      toast.error("更新に失敗しました");
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("ja-JP");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">名刺一覧</h1>
          <p className="text-muted-foreground mt-1">
            {filterEventId === "all" 
              ? `${cards?.length || 0}件の名刺`
              : `${filteredCards.length}件 / 全${cards?.length || 0}件`
            }
          </p>
        </div>
      </div>

      {/* Filter */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Filter className="w-4 h-4" />
            フィルター
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 items-center">
            <Select value={filterEventId} onValueChange={setFilterEventId}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Leads Resourceで絞り込み" />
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
              <Button variant="ghost" size="sm" onClick={() => setFilterEventId("all")}>
                <X className="w-4 h-4 mr-1" />
                クリア
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Cards Table */}
      <Card>
        <CardContent className="p-0">
          <ScrollArea className="w-full">
            <div className="min-w-[2000px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px] sticky left-0 bg-background z-10">画像</TableHead>
                    <TableHead className="w-[120px]">名前</TableHead>
                    <TableHead className="w-[180px]">メール</TableHead>
                    <TableHead className="w-[150px]">会社HP</TableHead>
                    <TableHead className="w-[200px]">会社住所</TableHead>
                    <TableHead className="w-[150px]">会社名</TableHead>
                    <TableHead className="w-[120px]">携帯番号</TableHead>
                    <TableHead className="w-[120px]">肩書き</TableHead>
                    <TableHead className="w-[100px]">部署</TableHead>
                    <TableHead className="w-[120px]">電話番号</TableHead>
                    <TableHead className="w-[180px]">Leads Resource</TableHead>
                    <TableHead className="w-[100px]">Contact Person</TableHead>
                    <TableHead className="w-[100px]">Industry</TableHead>
                    <TableHead className="w-[100px]">Status</TableHead>
                    <TableHead className="w-[200px]">対方需求/Concern</TableHead>
                    <TableHead className="w-[100px]">Last Follow-up</TableHead>
                    <TableHead className="w-[100px]">Next Follow-up</TableHead>
                    <TableHead className="w-[200px]">Meeting Notes</TableHead>
                    <TableHead className="w-[100px]">Created By</TableHead>
                    <TableHead className="w-[100px]">Created Time</TableHead>
                    <TableHead className="w-[80px]">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCards.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={21} className="text-center py-8 text-muted-foreground">
                        <CreditCard className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>名刺がありません</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCards.map((card) => (
                      <TableRow key={card.id}>
                        <TableCell className="sticky left-0 bg-background z-10">
                          {card.imageUrl ? (
                            <div 
                              className="relative w-16 h-10 cursor-pointer group"
                              onClick={() => setPreviewImage(card.imageUrl)}
                            >
                              <img
                                src={card.imageUrl}
                                alt="名刺"
                                className="w-full h-full object-cover rounded"
                              />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded">
                                <ZoomIn className="w-4 h-4 text-white" />
                              </div>
                            </div>
                          ) : (
                            <div className="w-16 h-10 bg-muted rounded flex items-center justify-center">
                              <CreditCard className="w-4 h-4 text-muted-foreground" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="font-medium truncate max-w-[120px]">{card.name || "-"}</TableCell>
                        <TableCell className="truncate max-w-[180px]">{card.email || "-"}</TableCell>
                        <TableCell className="truncate max-w-[150px]">
                          {card.companyWebsite ? (
                            <a href={card.companyWebsite} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                              {card.companyWebsite}
                            </a>
                          ) : "-"}
                        </TableCell>
                        <TableCell className="truncate max-w-[200px]">{card.companyAddress || "-"}</TableCell>
                        <TableCell className="truncate max-w-[150px]">{card.company || "-"}</TableCell>
                        <TableCell className="truncate max-w-[120px]">{card.mobile || "-"}</TableCell>
                        <TableCell className="truncate max-w-[120px]">{card.title || "-"}</TableCell>
                        <TableCell className="truncate max-w-[100px]">{card.department || "-"}</TableCell>
                        <TableCell className="truncate max-w-[120px]">{card.phone || "-"}</TableCell>
                        <TableCell>
                          <Select
                            value={card.leadsResource?.toString() ?? "none"}
                            onValueChange={(value) => 
                              handleInlineEventChange(card.id, value === "none" ? null : parseInt(value))
                            }
                          >
                            <SelectTrigger className="h-8 w-[160px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">-</SelectItem>
                              {events?.map((event) => (
                                <SelectItem key={event.id} value={event.id.toString()}>
                                  {event.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="truncate max-w-[100px]">{card.contactPerson || "-"}</TableCell>
                        <TableCell className="truncate max-w-[100px]">{card.industry || "-"}</TableCell>
                        <TableCell className="truncate max-w-[100px]">{card.currentStatus || "-"}</TableCell>
                        <TableCell className="truncate max-w-[200px]">{card.concerns || "-"}</TableCell>
                        <TableCell>{formatDate(card.lastFollowUpDate)}</TableCell>
                        <TableCell>{formatDate(card.nextFollowUpDate)}</TableCell>
                        <TableCell className="truncate max-w-[200px]">{card.meetingNotes || "-"}</TableCell>
                        <TableCell className="truncate max-w-[100px]">{card.createdBy || "-"}</TableCell>
                        <TableCell>{formatDate(card.createdAt)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleEdit(card)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => setDeleteCardId(card.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Image Preview Modal */}
      <Dialog open={previewImage !== null} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>名刺画像</DialogTitle>
          </DialogHeader>
          {previewImage && (
            <div className="flex justify-center">
              <img
                src={previewImage}
                alt="名刺"
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editingCard !== null} onOpenChange={(open) => !open && setEditingCard(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>名刺情報を編集</DialogTitle>
            <DialogDescription>
              名刺の情報を編集できます
            </DialogDescription>
          </DialogHeader>
          {editingCard && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>名前</Label>
                  <Input
                    value={editingCard.name || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, name: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>メールアドレス</Label>
                  <Input
                    value={editingCard.email || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, email: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>会社HP</Label>
                  <Input
                    value={editingCard.companyWebsite || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, companyWebsite: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>会社名</Label>
                  <Input
                    value={editingCard.company || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, company: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>会社住所</Label>
                <Input
                  value={editingCard.companyAddress || ""}
                  onChange={(e) => setEditingCard({ ...editingCard, companyAddress: e.target.value || null })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>携帯番号</Label>
                  <Input
                    value={editingCard.mobile || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, mobile: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>電話番号</Label>
                  <Input
                    value={editingCard.phone || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, phone: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>肩書き</Label>
                  <Input
                    value={editingCard.title || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, title: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>部署</Label>
                  <Input
                    value={editingCard.department || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, department: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Leads Resource</Label>
                  <Select
                    value={editingCard.leadsResource?.toString() ?? "none"}
                    onValueChange={(value) => setEditingCard({ 
                      ...editingCard, 
                      leadsResource: value === "none" ? null : parseInt(value) 
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">なし</SelectItem>
                      {events?.map((event) => (
                        <SelectItem key={event.id} value={event.id.toString()}>
                          {event.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Contact Person</Label>
                  <Input
                    value={editingCard.contactPerson || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, contactPerson: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Industry</Label>
                  <Input
                    value={editingCard.industry || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, industry: e.target.value || null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Current Status</Label>
                  <Input
                    value={editingCard.currentStatus || ""}
                    onChange={(e) => setEditingCard({ ...editingCard, currentStatus: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>対方需求/Concern</Label>
                <Textarea
                  value={editingCard.concerns || ""}
                  onChange={(e) => setEditingCard({ ...editingCard, concerns: e.target.value || null })}
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Last Follow-up Date</Label>
                  <Input
                    type="date"
                    value={editingCard.lastFollowUpDate ? new Date(editingCard.lastFollowUpDate).toISOString().split('T')[0] : ""}
                    onChange={(e) => setEditingCard({ 
                      ...editingCard, 
                      lastFollowUpDate: e.target.value ? new Date(e.target.value) : null 
                    })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Next Follow-up Date</Label>
                  <Input
                    type="date"
                    value={editingCard.nextFollowUpDate ? new Date(editingCard.nextFollowUpDate).toISOString().split('T')[0] : ""}
                    onChange={(e) => setEditingCard({ 
                      ...editingCard, 
                      nextFollowUpDate: e.target.value ? new Date(e.target.value) : null 
                    })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Meeting Notes</Label>
                <Textarea
                  value={editingCard.meetingNotes || ""}
                  onChange={(e) => setEditingCard({ ...editingCard, meetingNotes: e.target.value || null })}
                  rows={4}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingCard(null)}>
              キャンセル
            </Button>
            <Button onClick={handleSaveEdit} disabled={updateMutation.isPending}>
              {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteCardId !== null} onOpenChange={(open) => !open && setDeleteCardId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>名刺を削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              この操作は取り消せません。名刺データと画像が完全に削除されます。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>キャンセル</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>
              削除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
