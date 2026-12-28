import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { formatDateVN, getTodayISO } from '../utils/date';
import { CandidateRosterSection } from '../components/CandidateRosterSection';
import { useToast } from '../components/Toast';

export function PublicRosterPage() {
  const { showToast } = useToast();
  const today = getTodayISO();

  const [candidates, setCandidates] = useState([]);
  const [dates, setDates] = useState([]);
  const [summary, setSummary] = useState({ total: 0, today: 0, upcoming: 0, past: 0, dateCount: 0 });
  const [loading, setLoading] = useState(true);

  const loadRoster = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getCandidates({ today });
      setCandidates(res.items || []);
      setDates(res.dates || []);
      setSummary(res.summary || { total: 0, today: 0, upcoming: 0, past: 0, dateCount: 0 });
    } catch (err) {
      showToast(err.message || 'Không thể tải danh sách thi', 'error');
    } finally {
      setLoading(false);
    }
  }, [today, showToast]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  return (
    <section className="public-roster-page" aria-labelledby="public-roster-heading">
      <div className="dashboard-fixed-top">
        <div className="section-header">
          <div>
            <h1 className="page-title" id="public-roster-heading">
              Danh sách thí sinh dự thi theo ngày
            </h1>
            <p className="page-desc">
              Tra cứu nhanh lịch thi cá nhân theo Mã nhân viên, Họ tên, Khoa/phòng, Chuyên khoa đăng ký hoặc Ngày thi.
            </p>
          </div>
        </div>

        <div className="stats-strip roster-stats-strip">
          <div className="stat-card">
            <div className="stat-label">Tổng số thí sinh</div>
            <div className="stat-value">{summary.total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Thi hôm nay ({formatDateVN(today)})</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>
              {summary.today}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Lịch sắp tới</div>
            <div className="stat-value" style={{ color: '#190072' }}>
              {summary.upcoming}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Số ngày thi</div>
            <div className="stat-value">{summary.dateCount}</div>
          </div>
        </div>
      </div>

      <CandidateRosterSection
        candidates={candidates}
        dates={dates}
        today={today}
        loading={loading}
      />
    </section>
  );
}
