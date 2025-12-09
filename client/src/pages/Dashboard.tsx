import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CreditCard, Building2, Users, Calendar, TrendingUp } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#ff7300'];

export default function Dashboard() {
  const { data: cards, isLoading: cardsLoading } = trpc.businessCard.list.useQuery();
  const { data: events } = trpc.event.list.useQuery();
  const { data: industries } = trpc.industry.list.useQuery();
  const { data: statuses } = trpc.status.list.useQuery();

  if (cardsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  // イベント別名刺数
  const eventData = events?.map(event => ({
    name: event.name.length > 15 ? event.name.substring(0, 15) + '...' : event.name,
    fullName: event.name,
    count: cards?.filter(card => String(card.leadsResource) === String(event.id)).length || 0
  })).filter(e => e.count > 0) || [];

  // イベントなしの名刺数
  const noEventCount = cards?.filter(card => !card.leadsResource).length || 0;
  if (noEventCount > 0) {
    eventData.push({ name: 'イベントなし', fullName: 'イベントなし', count: noEventCount });
  }

  // 業種別名刺数
  const industryData = industries?.map(industry => ({
    name: industry.name.length > 10 ? industry.name.substring(0, 10) + '...' : industry.name,
    fullName: industry.name,
    count: cards?.filter(card => card.industry === industry.name).length || 0
  })).filter(i => i.count > 0) || [];

  const noIndustryCount = cards?.filter(card => !card.industry).length || 0;
  if (noIndustryCount > 0) {
    industryData.push({ name: '未分類', fullName: '未分類', count: noIndustryCount });
  }

  // ステータス別名刺数
  const statusData = statuses?.map(status => ({
    name: status.name,
    count: cards?.filter(card => card.currentStatus === status.name).length || 0
  })).filter(s => s.count > 0) || [];

  const noStatusCount = cards?.filter(card => !card.currentStatus).length || 0;
  if (noStatusCount > 0) {
    statusData.push({ name: '未設定', count: noStatusCount });
  }

  // 時系列データ（日別登録数）
  const dateMap = new Map<string, number>();
  cards?.forEach(card => {
    const date = new Date(card.createdAt).toLocaleDateString('ja-JP');
    dateMap.set(date, (dateMap.get(date) || 0) + 1);
  });
  const timeSeriesData = Array.from(dateMap.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // 担当者別名刺数
  const contactPersonMap = new Map<string, number>();
  cards?.forEach(card => {
    const person = card.contactPerson || '未割当';
    contactPersonMap.set(person, (contactPersonMap.get(person) || 0) + 1);
  });
  const contactPersonData = Array.from(contactPersonMap.entries())
    .map(([name, count]) => ({ name: name.length > 10 ? name.substring(0, 10) + '...' : name, fullName: name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // サマリー統計
  const totalCards = cards?.length || 0;
  const totalCompanies = new Set(cards?.map(c => c.company).filter(Boolean)).size;
  const followUpNeeded = cards?.filter(card => {
    if (!card.nextFollowUpDate) return false;
    return new Date(card.nextFollowUpDate) <= new Date();
  }).length || 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">ダッシュボード</h1>

      {/* サマリーカード */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">総名刺数</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCards}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">会社数</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCompanies}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">イベント数</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{events?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">要フォローアップ</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{followUpNeeded}</div>
          </CardContent>
        </Card>
      </div>

      {/* グラフ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* イベント別名刺数 */}
        <Card>
          <CardHeader>
            <CardTitle>イベント別名刺数</CardTitle>
          </CardHeader>
          <CardContent>
            {eventData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={eventData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {eventData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name, props) => [value, props.payload.fullName]} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>

        {/* ステータス別名刺数 */}
        <Card>
          <CardHeader>
            <CardTitle>ステータス別名刺数</CardTitle>
          </CardHeader>
          <CardContent>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {statusData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>

        {/* 業種別名刺数 */}
        <Card>
          <CardHeader>
            <CardTitle>業種別名刺数</CardTitle>
          </CardHeader>
          <CardContent>
            {industryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={industryData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} />
                  <Tooltip formatter={(value, name, props) => [value, props.payload.fullName]} />
                  <Bar dataKey="count" fill="#8884d8">
                    {industryData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>

        {/* 担当者別名刺数 */}
        <Card>
          <CardHeader>
            <CardTitle>担当者別名刺数</CardTitle>
          </CardHeader>
          <CardContent>
            {contactPersonData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={contactPersonData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value, name, props) => [value, props.payload.fullName]} />
                  <Bar dataKey="count" fill="#82ca9d">
                    {contactPersonData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>

        {/* 時系列登録数 */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>名刺登録推移</CardTitle>
          </CardHeader>
          <CardContent>
            {timeSeriesData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={timeSeriesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="count" stroke="#8884d8" name="登録数" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
