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
import { Edit, Trash2, Loader2, CreditCard, Filter, X, ZoomIn, RefreshCw, Plus, Settings, Download } from "lucide-react";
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
  const [reocrId, setReocrId] = useState<number | null>(null);
  const [newIndustry, setNewIndustry] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [showIndustryManager, setShowIndustryManager] = useState(false);
  const [showStatusManager, setShowStatusManager] = useState(false);
  const [showEventManager, setShowEventManager] = useState(false);
  const [newEventName, setNewEventName] = useState("");

  const { data: cards, isLoading, refetch } = trpc.businessCard.list.useQuery();

  const handleExportCSV = () => {
    if (!cards || cards.length === 0) {
      toast.error("エクスポートするデータがありません");
      return;
    }

    const headers = [
      "名前", "メール", "会社HP", "会社住所", "会社名", "携帯番号",
      "肩書き", "部署", "電話番号", "Leads Resource", "Contact Person",
      "Industry", "Status", "Concern", "Last Follow-up", "Next Follow-up",
      "Meeting Notes", "Created By", "Created At"
    ];

    const dataToExport = filterEventId === "all" ? cards : filteredCards;

    const rows = dataToExport.map(card => [
      card.name || "",
      card.email || "",
      card.companyWebsite || "",
      card.companyAddress || "",
      card.company || "",
      card.mobile || "",
      card.title || "",
      card.department || "",
      card.phone || "",
      card.leadsResourceName || "",
      card.contactPerson || "",
      card.industry || "",
      card.currentStatus || "",
      card.concerns || "",
      card.lastFollowUpDate ? new Date(card.lastFollowUpDate).toLocaleDateString("ja-JP") : "",
      card.nextFollowUpDate ? new Date(card.nextFollowUpDate).toLocaleDateString("ja-JP") : "",
      card.meetingNotes || "",
      card.createdBy || "",
      new Date(card.createdAt).toLocaleDateString("ja-JP")
    ]);

    const escapeCSV = (value: string) => {
      if (value.includes(",") || value.includes("\"") || value.includes("\n")) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map(row => row.map(escapeCSV).join(","))
    ].join("\n");

    const BOM = "\uFEFF";
    const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `business_cards_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`${dataToExport.length}件の名刺をエクスポートしました`);
  };
  const { data: events, refetch: refetchEvents } = trpc.event.list.useQuery();
  const { data: industries, refetch: refetchIndustries } = trpc.industry.list.useQuery();
  const { data: statuses, refetch: refetchStatuses } = trpc.status.list.useQuery();
  const { data: users } = trpc.users.list.useQuery();
  
  const updateMutation = trpc.businessCard.update.useMutation();
  const deleteMutation = trpc.businessCard.delete.useMutation();
  const reocrMutation = trpc.businessCard.reocr.useMutation();
  const createIndustryMutation = trpc.industry.create.useMutation();
  const deleteIndustryMutation = trpc.industry.delete.useMutation();
  const createStatusMutation = trpc.status.create.useMutation();
  const deleteStatusMutation = trpc.status.delete.useMutation();
  const createEventMutation = trpc.event.create.useMutation();
  const deleteEventMutation = trpc.event.delete.useMutation();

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
        createdBy: editingCard.createdBy,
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

  const handleReocr = async (cardId: number) => {
    setReocrId(cardId);
    try {
      await reocrMutation.mutateAsync({ id: cardId });
      toast.success("再OCRが完了しました");
      refetch();
    } catch (error) {
      toast.error("再OCRに失敗しました");
    } finally {
      setReocrId(null);
    }
  };

  const handleInlineChange = async (cardId: number, field: string, value: string | number | null) => {
    try {
      await updateMutation.mutateAsync({ id: cardId, [field]: value });
      toast.success("更新しました");
      refetch();
    } catch (error) {
      toast.error("更新に失敗しました");
    }
  };

  const handleAddIndustry = async () => {
    if (!newIndustry.trim()) return;
    try {
      await createIndustryMutation.mutateAsync({ name: newIndustry.trim() });
      toast.success("業種を追加しました");
      setNewIndustry("");
      refetchIndustries();
    } catch (error) {
      toast.error("追加に失敗しました");
    }
  };

  const handleDeleteIndustry = async (id: number) => {
    try {
      await deleteIndustryMutation.mutateAsync({ id });
      toast.success("業種を削除しました");
      refetchIndustries();
    } catch (error) {
      toast.error("削除に失敗しました");
    }
  };

  const handleAddStatus = async () => {
    if (!newStatus.trim()) return;
    try {
      await createStatusMutation.mutateAsync({ name: newStatus.trim() });
      toast.success("ステータスを追加しました");
      setNewStatus("");
      refetchStatuses();
    } catch (error) {
      toast.error("追加に失敗しました");
    }
  };

  const handleDeleteStatus = async (id: number) => {
    try {
      await deleteStatusMutation.mutateAsync({ id });
      toast.success("ステータスを削除しました");
      refetchStatuses();
    } catch (error) {
      toast.error("削除に失敗しました");
    }
  };

  const handleAddEvent = async () => {
    if (!newEventName.trim()) return;
    try {
      await createEventMutation.mutateAsync({ name: newEventName.trim() });
      toast.success("イベントを追加しました");
      setNewEventName("");
      refetchEvents();
    } catch (error) {
      toast.error("追加に失敗しました");
    }
  };

  const handleDeleteEvent = async (id: number) => {
    try {
      await deleteEventMutation.mutateAsync({ id });
      toast.success("イベントを削除しました");
      refetchEvents();
      // Reset filter if deleted event was selected
      if (filterEventId === id.toString()) {
        setFilterEventId("all");
      }
    } catch (error) {
      toast.error("削除に失敗しました");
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
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download className="w-4 h-4 mr-1" />
            CSVエクスポート
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowEventManager(true)}>
            <Settings className="w-4 h-4 mr-1" />
            イベント管理
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowIndustryManager(true)}>
            <Settings className="w-4 h-4 mr-1" />
            業種管理
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowStatusManager(true)}>
            <Settings className="w-4 h-4 mr-1" />
            ステータス管理
          </Button>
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
            <div className="min-w-[2400px]">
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
                    <TableHead className="w-[150px]">Contact Person</TableHead>
                    <TableHead className="w-[150px]">Industry</TableHead>
                    <TableHead className="w-[150px]">Status</TableHead>
                    <TableHead className="w-[200px]">Concern</TableHead>
                    <TableHead className="w-[120px]">Last Follow-up</TableHead>
                    <TableHead className="w-[120px]">Next Follow-up</TableHead>
                    <TableHead className="w-[200px]">Meeting Notes</TableHead>
                    <TableHead className="w-[120px]">Created By</TableHead>
                    <TableHead className="w-[100px]">Created Time</TableHead>
                    <TableHead className="w-[120px]">操作</TableHead>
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
                              <img src={card.imageUrl} alt="名刺" className="w-full h-full object-cover rounded" />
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
                            onValueChange={(value) => handleInlineChange(card.id, "leadsResource", value === "none" ? null : parseInt(value))}
                          >
                            <SelectTrigger className="h-8 w-[160px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">-</SelectItem>
                              {events?.map((event) => (
                                <SelectItem key={event.id} value={event.id.toString()}>{event.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={card.contactPerson ?? "none"}
                            onValueChange={(value) => handleInlineChange(card.id, "contactPerson", value === "none" ? null : value)}
                          >
                            <SelectTrigger className="h-8 w-[130px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">-</SelectItem>
                              {users?.map((user) => (
                                <SelectItem key={user.id} value={user.name || user.email || `User ${user.id}`}>
                                  {user.name || user.email || `User ${user.id}`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={card.industry ?? "none"}
                            onValueChange={(value) => handleInlineChange(card.id, "industry", value === "none" ? null : value)}
                          >
                            <SelectTrigger className="h-8 w-[130px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">-</SelectItem>
                              {industries?.map((ind) => (
                                <SelectItem key={ind.id} value={ind.name}>{ind.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={card.currentStatus ?? "none"}
                            onValueChange={(value) => handleInlineChange(card.id, "currentStatus", value === "none" ? null : value)}
                          >
                            <SelectTrigger className="h-8 w-[130px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">-</SelectItem>
                              {statuses?.map((status) => (
                                <SelectItem key={status.id} value={status.name}>{status.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input
                            className="h-8 w-[180px]"
                            value={card.concerns || ""}
                            onChange={(e) => handleInlineChange(card.id, "concerns", e.target.value || null)}
                            placeholder="入力..."
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="date"
                            className="h-8 w-[110px]"
                            value={card.lastFollowUpDate ? new Date(card.lastFollowUpDate).toISOString().split('T')[0] : ""}
                            onChange={(e) => handleInlineChange(card.id, "lastFollowUpDate", e.target.value || null)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="date"
                            className="h-8 w-[110px]"
                            value={card.nextFollowUpDate ? new Date(card.nextFollowUpDate).toISOString().split('T')[0] : ""}
                            onChange={(e) => handleInlineChange(card.id, "nextFollowUpDate", e.target.value || null)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            className="h-8 w-[180px]"
                            value={card.meetingNotes || ""}
                            onChange={(e) => handleInlineChange(card.id, "meetingNotes", e.target.value || null)}
                            placeholder="入力..."
                          />
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">{card.createdBy || "-"}</span>
                        </TableCell>
                        <TableCell>{formatDate(card.createdAt)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleReocr(card.id)}
                              disabled={reocrId === card.id}
                              title="再OCR"
                            >
                              {reocrId === card.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <RefreshCw className="w-4 h-4" />
                              )}
                            </Button>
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
              <img src={previewImage} alt="名刺" className="max-w-full max-h-[70vh] object-contain rounded-lg" />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Industry Manager Dialog */}
      <Dialog open={showIndustryManager} onOpenChange={setShowIndustryManager}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>業種管理</DialogTitle>
            <DialogDescription>業種の追加・削除ができます</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="新しい業種名"
                value={newIndustry}
                onChange={(e) => setNewIndustry(e.target.value)}
              />
              <Button onClick={handleAddIndustry} disabled={!newIndustry.trim()}>
                <Plus className="w-4 h-4 mr-1" />
                追加
              </Button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {industries?.map((ind) => (
                <div key={ind.id} className="flex items-center justify-between p-2 bg-muted rounded">
                  <span>{ind.name}</span>
                  <Button variant="ghost" size="sm" onClick={() => handleDeleteIndustry(ind.id)}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Status Manager Dialog */}
      <Dialog open={showStatusManager} onOpenChange={setShowStatusManager}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ステータス管理</DialogTitle>
            <DialogDescription>ステータスの追加・削除ができます</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="新しいステータス名"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              />
              <Button onClick={handleAddStatus} disabled={!newStatus.trim()}>
                <Plus className="w-4 h-4 mr-1" />
                追加
              </Button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {statuses?.map((status) => (
                <div key={status.id} className="flex items-center justify-between p-2 bg-muted rounded">
                  <span>{status.name}</span>
                  <Button variant="ghost" size="sm" onClick={() => handleDeleteStatus(status.id)}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editingCard !== null} onOpenChange={(open) => !open && setEditingCard(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>名刺情報を編集</DialogTitle>
            <DialogDescription>名刺の情報を編集できます</DialogDescription>
          </DialogHeader>
          {editingCard && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>名前</Label>
                  <Input value={editingCard.name || ""} onChange={(e) => setEditingCard({ ...editingCard, name: e.target.value || null })} />
                </div>
                <div className="space-y-2">
                  <Label>メールアドレス</Label>
                  <Input value={editingCard.email || ""} onChange={(e) => setEditingCard({ ...editingCard, email: e.target.value || null })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>会社HP</Label>
                  <Input value={editingCard.companyWebsite || ""} onChange={(e) => setEditingCard({ ...editingCard, companyWebsite: e.target.value || null })} />
                </div>
                <div className="space-y-2">
                  <Label>会社名</Label>
                  <Input value={editingCard.company || ""} onChange={(e) => setEditingCard({ ...editingCard, company: e.target.value || null })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>会社住所</Label>
                <Input value={editingCard.companyAddress || ""} onChange={(e) => setEditingCard({ ...editingCard, companyAddress: e.target.value || null })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>携帯番号</Label>
                  <Input value={editingCard.mobile || ""} onChange={(e) => setEditingCard({ ...editingCard, mobile: e.target.value || null })} />
                </div>
                <div className="space-y-2">
                  <Label>電話番号</Label>
                  <Input value={editingCard.phone || ""} onChange={(e) => setEditingCard({ ...editingCard, phone: e.target.value || null })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>肩書き</Label>
                  <Input value={editingCard.title || ""} onChange={(e) => setEditingCard({ ...editingCard, title: e.target.value || null })} />
                </div>
                <div className="space-y-2">
                  <Label>部署</Label>
                  <Input value={editingCard.department || ""} onChange={(e) => setEditingCard({ ...editingCard, department: e.target.value || null })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Leads Resource</Label>
                  <Select
                    value={editingCard.leadsResource?.toString() ?? "none"}
                    onValueChange={(value) => setEditingCard({ ...editingCard, leadsResource: value === "none" ? null : parseInt(value) })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">なし</SelectItem>
                      {events?.map((event) => (
                        <SelectItem key={event.id} value={event.id.toString()}>{event.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Contact Person</Label>
                  <Select
                    value={editingCard.contactPerson ?? "none"}
                    onValueChange={(value) => setEditingCard({ ...editingCard, contactPerson: value === "none" ? null : value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">なし</SelectItem>
                      {users?.map((user) => (
                        <SelectItem key={user.id} value={user.name || user.email || `User ${user.id}`}>
                          {user.name || user.email || `User ${user.id}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Industry</Label>
                  <Select
                    value={editingCard.industry ?? "none"}
                    onValueChange={(value) => setEditingCard({ ...editingCard, industry: value === "none" ? null : value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">なし</SelectItem>
                      {industries?.map((ind) => (
                        <SelectItem key={ind.id} value={ind.name}>{ind.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={editingCard.currentStatus ?? "none"}
                    onValueChange={(value) => setEditingCard({ ...editingCard, currentStatus: value === "none" ? null : value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">なし</SelectItem>
                      {statuses?.map((status) => (
                        <SelectItem key={status.id} value={status.name}>{status.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Concern</Label>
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
                    onChange={(e) => setEditingCard({ ...editingCard, lastFollowUpDate: e.target.value ? new Date(e.target.value) : null })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Next Follow-up Date</Label>
                  <Input
                    type="date"
                    value={editingCard.nextFollowUpDate ? new Date(editingCard.nextFollowUpDate).toISOString().split('T')[0] : ""}
                    onChange={(e) => setEditingCard({ ...editingCard, nextFollowUpDate: e.target.value ? new Date(e.target.value) : null })}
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
              <div className="space-y-2">
                <Label>Created By</Label>
                <Input
                  value={editingCard.createdBy || "-"}
                  disabled
                  className="bg-muted"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingCard(null)}>キャンセル</Button>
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
            <AlertDialogDescription>この操作は取り消せません。名刺データと画像が完全に削除されます。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>キャンセル</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>削除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Event Manager Dialog */}
      <Dialog open={showEventManager} onOpenChange={setShowEventManager}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>イベント管理</DialogTitle>
            <DialogDescription>イベント（Leads Resource）の追加・削除ができます</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="新しいイベント名"
                value={newEventName}
                onChange={(e) => setNewEventName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddEvent()}
              />
              <Button onClick={handleAddEvent} disabled={!newEventName.trim()}>
                <Plus className="w-4 h-4 mr-1" />追加
              </Button>
            </div>
            <div className="border rounded-lg divide-y max-h-64 overflow-auto">
              {events?.length === 0 && (
                <div className="p-4 text-center text-muted-foreground">イベントがありません</div>
              )}
              {events?.map((event) => (
                <div key={event.id} className="flex items-center justify-between p-3">
                  <span>{event.name}</span>
                  <Button variant="ghost" size="sm" onClick={() => handleDeleteEvent(event.id)}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
