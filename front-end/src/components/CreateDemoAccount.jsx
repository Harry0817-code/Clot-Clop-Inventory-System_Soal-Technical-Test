import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { UserCheck, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { registerDemoAccount, getDemoAccount } from '../utils/network-data';
import { DEMO_ACCOUNTS } from '../utils/demoAccounts';

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function CreateDemoAccount({ onDemoLockChange }) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [notification, setNotification] = useState(null);
  const formContext = useFormContext();

  const handleOpenDemoDropdown = async () => {
    if (isLoading) return;

    setIsLoading(true);
    setNotification(null);

    try {
      const [isExistDemoAccount] = await Promise.all([
        getDemoAccount(),
        delay(800),
      ]);
      if (isExistDemoAccount.data.length > 0) {
        const accountsList = Array.isArray(isExistDemoAccount.data)
          ? isExistDemoAccount.data
          : [isExistDemoAccount.data];

        const demoAccounts = accountsList.map(({ email, id }) => {
          const account = DEMO_ACCOUNTS.find((account) => account.email === email);

          return { ...account, id };
        }).filter(Boolean);

        setDemoAccounts(demoAccounts);
        setIsDropdownOpen(true);
        onDemoLockChange?.(true);
        setNotification({
          type: 'success',
          message: 'Akun demo berhasil didapatkan di database.',
        });
        return;
      }

      const [result] = await Promise.all([
        registerDemoAccount(),
        delay(800),
      ]);

      if (!result || result.error || !result.data) {
        setNotification({
          type: 'error',
          message: 'Terjadi kesalahan saat menyimpan akun demo ke database.',
        });
        return;
      }

      const accountsList = Array.isArray(result.data)
        ? result.data
        : [result.data];

      const demoAccounts = accountsList.map(({ email, id }) => {
        const account = DEMO_ACCOUNTS.find((account) => account.email === email);

        return { ...account, id };
      }).filter(Boolean);

      setDemoAccounts(demoAccounts);
      setIsDropdownOpen(true);
      onDemoLockChange?.(true);
      setNotification({
        type: 'success',
        message: 'Akun demo berhasil disimpan di database.',
      });
    } catch {
      setNotification({
        type: 'error',
        message: 'Gagal terhubung ke database saat menyiapkan akun demo.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAccount = (event) => {
    const accountId = event.target.value;
    setSelectedAccountId(accountId);

    const account = demoAccounts.find((item) => String(item.id) === accountId);
    if (account) {
      if (formContext?.setValue) {
        formContext.setValue('email', account.email, { shouldValidate: true });
        formContext.setValue('password', account.password, { shouldValidate: true });
      }
      onDemoLockChange?.(false);
    } else {
      if (formContext?.setValue) {
        formContext.setValue('email', '');
        formContext.setValue('password', '');
      }
      onDemoLockChange?.(true);
    }
  };

  return (
    <div className="demo-account-container">
      {!isDropdownOpen ? (
        <button
          type="button"
          className="btn-demo-account"
          onClick={handleOpenDemoDropdown}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="demo-spinner" aria-hidden="true" />
              <span>Menyiapkan Akun Demo...</span>
            </>
          ) : (
            <>
              <UserCheck aria-hidden="true" />
              <span>Akun Demo</span>
            </>
          )}
        </button>
      ) : (
        <div className="demo-account-select-wrapper">
          <label htmlFor="demo-account-select">Pilih Akun Demo</label>
          <select
            id="demo-account-select"
            className="demo-account-select"
            value={selectedAccountId}
            onChange={handleSelectAccount}
          >
            <option value="">-- Pilih Akun &amp; Role --</option>
            {demoAccounts.map((account) => (
              <option key={account.id} value={String(account.id)}>
                {account.fullname} ({account.role})
              </option>
            ))}
          </select>
        </div>
      )}

      {notification && (
        <p
          className={`demo-account-notif ${notification.type === 'success' ? 'is-success' : 'is-error'}`}
          role={notification.type === 'error' ? 'alert' : 'status'}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 aria-hidden="true" />
          ) : (
            <AlertCircle aria-hidden="true" />
          )}
          <span>{notification.message}</span>
        </p>
      )}
    </div>
  );
}

export default CreateDemoAccount;
