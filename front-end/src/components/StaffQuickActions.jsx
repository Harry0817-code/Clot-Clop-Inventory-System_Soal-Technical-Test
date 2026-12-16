import { PackagePlus, PackageMinus, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const QUICK_ACTIONS = [
  {
    type: 'masuk',
    label: 'Barang Masuk',
    description: 'Catat stok barang yang baru diterima',
    className: 'quick-action-btn quick-action-in',
    Icon: PackagePlus,
  },
  {
    type: 'keluar',
    label: 'Barang Keluar',
    description: 'Catat pengiriman atau pengeluaran barang',
    className: 'quick-action-btn quick-action-out',
    Icon: PackageMinus,
  },
  {
    type: 'penyesuaian',
    label: 'Barang Rusak / Penyesuaian Stok',
    description: 'Catat barang rusak atau koreksi jumlah stok',
    className: 'quick-action-btn quick-action-adjust',
    Icon: SlidersHorizontal,
  },
];

function StaffQuickActions({ onSelectAction }) {
  const { user:userLogin } = useAuth();

  return (
    <section className="staff-quick-actions" aria-labelledby="staff-welcome-title">
      <div className="staff-welcome-banner">
        <span className="staff-welcome-eyebrow">Dashboard Staff</span>
        <h1 id="staff-welcome-title">Selamat datang {userLogin?.fullname}</h1>
        <p className="staff-welcome-subtitle">
          Pilih jenis pencatatan di bawah untuk memperbarui pergerakan stok barang.
        </p>
      </div>

      <div className="staff-action-panel">
        <h2 className="staff-action-heading">Pencatatan Barang</h2>
        <div className="staff-action-buttons" role="group" aria-label="Pencatatan Barang">
          {QUICK_ACTIONS.map(({ type, label, description, className, Icon }) => (
            <button
              key={type}
              type="button"
              className={className}
              onClick={() => onSelectAction?.(type)}
            >
              <span className="quick-action-icon" aria-hidden="true">
                <Icon />
              </span>
              <span className="quick-action-text">
                <strong>{label}</strong>
                <small>{description}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default StaffQuickActions;
