import { useState, useMemo } from "react";
import { THEME_CONFIG, type ThemeKey } from "@/lib/themeConfig";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import FloatingBackground from "@/components/FloatingBackground";
import ConfettiCanvas from "@/components/ConfettiCanvas";
import SavingsCalendar from "@/components/SavingsCalendar";
import GoalCard, { type Goal } from "@/components/GoalCard";
import AddGoalForm from "@/components/AddGoalForm";
import ExpensePanel, { type Expense } from "@/components/ExpensePanel";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Redirect } from "wouter";

interface SavingsHistory {
  date: string;
  amount: number;
  goalId: number;
}

export default function Home() {
  const [theme, setTheme] = useState<ThemeKey>("spooky");
  const [showConfetti, setShowConfetti] = useState(false);
  const [showExpensePanel, setShowExpensePanel] = useState(false);
  const [dailyInputs, setDailyInputs] = useState<Record<number, string>>({});

  const queryClient = useQueryClient();

  const { data: user, isLoading: userIsLoading } = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const res = await fetch("/api/me");
      if (!res.ok) {
        throw new Error("Not logged in");
      }
      return res.json();
    },
    retry: false,
  });

  const { data: goals = [], isLoading: goalsIsLoading } = useQuery<Goal[]>({
    queryKey: ["goals"],
    queryFn: async () => {
      const res = await fetch("/api/goals");
      const data = await res.json();
      return data.goals;
    },
    enabled: !!user,
  });

  const { data: expenses = [], isLoading: expensesIsLoading } = useQuery<
    Expense[]
  >({
    queryKey: ["expenses"],
    queryFn: async () => {
      const res = await fetch("/api/expenses");
      const data = await res.json();
      return data.expenses;
    },
    enabled: !!user,
  });

  const {
    data: savingsHistory = [],
    isLoading: savingsHistoryIsLoading,
  } = useQuery<SavingsHistory[]>({
    queryKey: ["savingsHistory"],
    queryFn: async () => {
      const res = await fetch("/api/savings-history");
      const data = await res.json();
      return data.savingsHistory;
    },
    enabled: !!user,
  });

  const createGoal = useMutation({
    mutationFn: async (
      newGoal: Omit<Goal, "id" | "userId" | "createdAt">,
    ) => {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newGoal),
      });
      const data = await res.json();
      return data.goal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
      triggerConfetti();
    },
  });

  const deleteGoal = useMutation({
    mutationFn: async (id: number) => {
      await fetch(`/api/goals/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
    },
  });

  const updateGoal = useMutation({
    mutationFn: async (goal: Goal) => {
      await fetch(`/api/goals/${goal.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(goal),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
    },
  });

  const createExpense = useMutation({
    mutationFn: async (
      newExpense: Omit<Expense, "id" | "userId" | "createdAt" | "date">,
    ) => {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newExpense),
      });
      const data = await res.json();
      return data.expense;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
    },
  });

  const deleteExpense = useMutation({
    mutationFn: async (id: number) => {
      await fetch(`/api/expenses/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
    },
  });

  const createSavingsHistory = useMutation({
    mutationFn: async (
      newHistory: Omit<SavingsHistory, "id" | "userId" | "createdAt">,
    ) => {
      await fetch("/api/savings-history", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newHistory),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["savingsHistory"] });
    },
  });

  const currentTheme = THEME_CONFIG[theme];
  const colors = currentTheme.colors;
  const ThemeIcons = currentTheme.IconComponents;

  const handleThemeChange = (newTheme: ThemeKey) => {
    setTheme(newTheme);
  };

  const handleAddGoal = (
    name: string,
    price: number,
    duration: number,
    savedAmount: number,
  ) => {
    createGoal.mutate({
      name,
      price,
      duration,
      saved: savedAmount,
    });
  };

  const handleDeleteGoal = (id: number) => {
    deleteGoal.mutate(id);
  };

  const handleLogContribution = (goalId: number) => {
    const amount = parseFloat(dailyInputs[goalId] || "0");
    if (amount <= 0) return;

    const goal = goals.find((g) => g.id === goalId);
    if (!goal) return;

    const newSaved = Math.min(goal.saved + amount, goal.price);

    updateGoal.mutate({ ...goal, saved: newSaved });

    const today = new Date().toISOString().split("T")[0];
    createSavingsHistory.mutate({
      date: today,
      amount,
      goalId,
    });

    setDailyInputs((prev) => {
      const newInputs = { ...prev };
      delete newInputs[goalId];
      return newInputs;
    });

    triggerConfetti();
  };

  const handleAddExpense = (name: string, amount: number) => {
    createExpense.mutate({ name, amount });
  };

  const handleDeleteExpense = (id: number) => {
    deleteExpense.mutate(id);
  };

  const triggerConfetti = () => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3000);
  };

  const totalExpenses = useMemo(() => {
    return expenses.reduce((sum, exp) => sum + exp.amount, 0);
  }, [expenses]);

  const totalSaved = useMemo(() => {
    return goals.reduce((sum, goal) => sum + goal.saved, 0);
  }, [goals]);

  const dailyActivities = useMemo(() => {
    const activities: Record<string, { saved: number; spent: number }> = {};

    expenses.forEach((exp) => {
      const dateKey = new Date(exp.createdAt).toISOString().split("T")[0];
      activities[dateKey] = activities[dateKey] || { saved: 0, spent: 0 };
      activities[dateKey].spent += exp.amount;
    });

    savingsHistory.forEach((sav) => {
      const dateKey = new Date(sav.createdAt).toISOString().split("T")[0];
      activities[dateKey] = activities[dateKey] || { saved: 0, spent: 0 };
      activities[dateKey].saved += sav.amount;
    });

    return activities;
  }, [expenses, savingsHistory]);

  if (userIsLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-orange-400 text-2xl">Loading your savings...</div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  return (
    <div
      className="min-h-screen relative overflow-hidden font-sans"
      style={{ background: currentTheme.gradient }}
    >
      <FloatingBackground icons={currentTheme.floatingIcons} />
      {showConfetti && <ConfettiCanvas emojis={currentTheme.confetti} />}

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-8">
        <header className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-8">
          <h1
            className={`text-4xl md:text-5xl font-bold ${colors.headerText} flex items-center gap-3`}
          >
            <ThemeIcons.HeaderIcon className="w-10 h-10" />
            {currentTheme.headerTitle}
          </h1>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => setShowExpensePanel(true)}
              variant="destructive"
              data-testid="button-open-expenses"
            >
              <ThemeIcons.ExpenseIcon className="w-4 h-4 mr-2" />
              Expenses
            </Button>
            <ThemeSwitcher
              currentTheme={theme}
              onThemeChange={handleThemeChange}
            />
          </div>
        </header>

        <div
          className={`flex flex-col sm:flex-row justify-center items-center gap-4 mb-8 ${colors.primaryBg} backdrop-blur-md rounded-lg p-4 border ${colors.primaryBorder} shadow-lg ${colors.calendarShadow}`}
        >
          <div className="flex items-center gap-2">
            <ThemeIcons.SparkleIcon
              className={`w-6 h-6 ${colors.tertiaryText}`}
            />
            <div>
              <div className={`text-sm ${colors.secondaryText}`}>
                Total Saved
              </div>
              <div
                className={`text-2xl font-bold ${colors.primaryText}`}
                data-testid="text-total-saved"
              >
                ${totalSaved.toFixed(2)}
              </div>
            </div>
          </div>
          <div
            className={`hidden sm:block w-px h-12 bg-gradient-to-b ${colors.secondaryBorder}`}
          ></div>
          <div className="flex items-center gap-2">
            <ThemeIcons.ExpenseIcon
              className={`w-6 h-6 ${colors.tertiaryText}`}
            />
            <div>
              <div className={`text-sm ${colors.secondaryText}`}>
                Total Expenses
              </div>
              <div
                className={`text-2xl font-bold ${colors.primaryText}`}
                data-testid="text-total-expenses"
              >
                ${totalExpenses.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-8 mb-8">
          <AddGoalForm colors={colors} onAddGoal={handleAddGoal} />
        </div>

        {goals.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-8xl mb-4">{currentTheme.emptyGoalsIcon}</div>
            <p className={`text-2xl ${colors.secondaryText}`}>
              No goals yet. Create your first savings goal!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                colors={colors}
                dailyInput={dailyInputs[goal.id] || ""}
                onDailyInputChange={(value) =>
                  setDailyInputs((prev) => ({ ...prev, [goal.id]: value }))
                }
                onLogContribution={() => handleLogContribution(goal.id)}
                onDelete={() => handleDeleteGoal(goal.id)}
              />
            ))}
          </div>
        )}

        <SavingsCalendar
          dailyActivities={dailyActivities}
          theme={currentTheme}
        />
      </div>

      {showExpensePanel && (
        <ExpensePanel
          expenses={expenses}
          totalExpenses={totalExpenses}
          ExpenseIcon={ThemeIcons.ExpenseIcon}
          onClose={() => setShowExpensePanel(false)}
          onAddExpense={handleAddExpense}
          onDeleteExpense={handleDeleteExpense}
        />
      )}
    </div>
  );
}
