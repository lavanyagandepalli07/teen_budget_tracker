import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ThemeColors } from '@/lib/themeConfig';

interface AddGoalFormProps {
  colors: ThemeColors;
  onAddGoal: (name: string, price: number, duration: number, savedAmount: number) => void;
}

export default function AddGoalForm({ colors, onAddGoal }: AddGoalFormProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    const target = Number(price);
    const days = Number(duration);
    const alreadySaved = savedAmount.trim() === '' ? 0 : Number(savedAmount);

    if (!name.trim()) return setError('Enter a name for your goal.');
    if (!Number.isFinite(target) || target <= 0 || Math.round(target * 100) < 1 || !Number.isSafeInteger(Math.round(target * 100))) return setError('Enter a valid target amount greater than $0.');
    if (!Number.isSafeInteger(days) || days < 1) return setError('Duration must be at least 1 day.');
    if (!Number.isFinite(alreadySaved) || alreadySaved < 0 || !Number.isSafeInteger(Math.round(alreadySaved * 100))) return setError('Enter a valid amount saved.');

    onAddGoal(name.trim(), target, days, Math.min(alreadySaved, target));
    setName('');
    setPrice('');
    setDuration('');
    setSavedAmount('');
    setError('');
    setShowForm(false);
  };

  if (!showForm) {
    return (
      <button
        onClick={() => setShowForm(true)}
        className={`${colors.addGoal} text-white px-8 py-4 rounded-xl shadow-xl transition-all duration-300 flex items-center gap-2 text-lg font-semibold`}
        data-testid="button-add-goal"
      >
        <Plus className="w-6 h-6" />
        Add New Goal
      </button>
    );
  }

  return (
    <div className={`${colors.primaryBg} backdrop-blur-sm p-6 rounded-xl border-2 ${colors.primaryBorder} shadow-lg w-full max-w-md`}>
      <div className="flex justify-between items-center mb-4">
        <h3 className={`text-xl font-bold ${colors.primaryText}`}>New Savings Goal</h3>
        <button
          onClick={() => { setShowForm(false); setError(''); }}
          className={`${colors.secondaryText} hover:text-white transition-colors`}
          data-testid="button-close-form"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-4">
        <Input
          placeholder="Goal name (e.g., New Phone)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={`${colors.secondaryBg} border ${colors.primaryBorder} ${colors.primaryText} placeholder:text-gray-500`}
          data-testid="input-goal-name"
        />
        <Input
          type="number"
          min="0.01"
          step="0.01"
          required
          placeholder="Target amount ($)"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className={`${colors.secondaryBg} border ${colors.primaryBorder} ${colors.primaryText} placeholder:text-gray-500`}
          data-testid="input-goal-price"
        />
        <Input
          type="number"
          min="1"
          step="1"
          required
          placeholder="Duration (days)"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          className={`${colors.secondaryBg} border ${colors.primaryBorder} ${colors.primaryText} placeholder:text-gray-500`}
          data-testid="input-goal-duration"
        />
        <Input
          type="number"
          min="0"
          step="0.01"
          placeholder="Already saved (optional)"
          value={savedAmount}
          onChange={(e) => setSavedAmount(e.target.value)}
          className={`${colors.secondaryBg} border ${colors.primaryBorder} ${colors.primaryText} placeholder:text-gray-500`}
          data-testid="input-goal-saved"
        />
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <Button
          onClick={handleSubmit}
          className="w-full bg-green-600 hover:bg-green-500 text-white"
          data-testid="button-submit-goal"
        >
          Create Goal
        </Button>
      </div>
    </div>
  );
}
