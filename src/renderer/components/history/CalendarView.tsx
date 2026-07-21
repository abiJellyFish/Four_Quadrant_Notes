import { useState, useEffect } from 'react';
import SnapshotView from './SnapshotView';

function CalendarView(): JSX.Element {
  const [dates, setDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadDates = async (): Promise<void> => {
    const res = await window.api.snapshot.getDates();
    if (res.success) setDates(res.data);
  };

  useEffect(() => {
    loadDates().then(() => setLoading(false));
  }, []);

  const handleGenerate = async (date: string): Promise<void> => {
    setGenerating(true);
    const res = await window.api.snapshot.createDaily(date);
    if (res.success) {
      await loadDates();
      setSelectedDate(date);
    }
    setGenerating(false);
  };

  // 生成最近 30 天的日期列表
  const today = new Date();
  const dateOptions: string[] = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dateOptions.push(d.toISOString().slice(0, 10));
  }

  if (loading) return <p className="text-gray-500 text-sm text-center mt-8">加载中...</p>;

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* 日期列表 */}
      <div className="w-[200px] bg-gray-800 border-r border-gray-700 overflow-y-auto p-3 shrink-0">
        <h2 className="text-gray-200 text-lg font-bold mb-3">历史记录</h2>
        <div className="flex flex-col gap-1">
          {dateOptions.map(date => {
            const hasSnapshot = dates.includes(date);
            const isToday = date === today.toISOString().slice(0, 10);
            return (
              <div key={date} className="flex items-center gap-1">
                <button
                  onClick={() => hasSnapshot ? setSelectedDate(date) : undefined}
                  disabled={!hasSnapshot}
                  className={`flex-1 text-left px-2 py-1.5 rounded text-sm transition-colors
                    ${selectedDate === date
                      ? 'bg-blue-900 text-blue-200'
                      : hasSnapshot
                        ? 'text-gray-300 hover:bg-gray-700 cursor-pointer'
                        : 'text-gray-600 cursor-default'
                    }`}
                  title={hasSnapshot ? `查看 ${date} 快照` : isToday ? '今天尚未结束，明日自动生成' : '该日期无快照'}
                >
                  {date}
                  {hasSnapshot ? ' ●' : ' ○'}
                </button>
                {/* 仅对非今天的空白日期显示"生成"按钮 */}
                {!hasSnapshot && !isToday && (
                  <button
                    onClick={() => handleGenerate(date)}
                    disabled={generating}
                    className="text-[10px] text-blue-400 hover:text-blue-300 disabled:text-gray-600 shrink-0 px-1"
                    title={`为 ${date} 生成快照`}
                  >
                    +
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 快照内容 */}
      <div className="flex-1 overflow-y-auto p-4">
        {selectedDate ? (
          <SnapshotView date={selectedDate} />
        ) : (
          <p className="text-gray-500 text-sm text-center mt-8">
            选择一个有快照的日期查看历史记录（●标记）
          </p>
        )}
      </div>
    </div>
  );
}

export default CalendarView;
