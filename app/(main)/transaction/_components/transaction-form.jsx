"use client";

import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { useRouter, useSearchParams } from "next/navigation";
import useFetch from "@/hooks/use-fetch";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

import { createTransaction, updateTransaction } from "@/actions/transaction";
import { ReceiptScanner } from "./receipt-scanner";
import CreateAccountDrawer from "@/components/create-account-drawer";
import { transactionSchema } from "@/app/lib/schema";

function NativeSelect({
  value,
  onChange,
  children,
  placeholder,
  className = "",
}) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {children}
    </select>
  );
}

export function AddTransactionForm({
  accounts,
  categories,
  editMode = false,
  initialData = null,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const hasShownSuccessToast = useRef(false);

  const defaultAccountId = accounts.find((ac) => ac.isDefault)?.id || "";

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    getValues,
    reset,
  } = useForm({
    resolver: zodResolver(transactionSchema),
    defaultValues:
      editMode && initialData
        ? {
            type: initialData.type,
            amount: initialData.amount.toString(),
            description: initialData.description,
            accountId: initialData.accountId,
            category: initialData.category,
            date: new Date(initialData.date),
            isRecurring: initialData.isRecurring,
            recurringInterval: initialData.recurringInterval || "",
          }
        : {
            type: "EXPENSE",
            amount: "",
            description: "",
            accountId: defaultAccountId,
            date: new Date(),
            isRecurring: false,
            category: "",
            recurringInterval: "",
          },
  });

  const {
    loading: transactionLoading,
    fn: transactionFn,
    data: transactionResult,
  } = useFetch(editMode ? updateTransaction : createTransaction);

  const type = watch("type");
  const isRecurring = watch("isRecurring");
  const date = watch("date");
  const accountId = watch("accountId");
  const category = watch("category");
  const recurringInterval = watch("recurringInterval");

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    const categoryExists = filteredCategories.some((cat) => cat.id === category);

    if (category && !categoryExists) {
      setValue("category", "", {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  }, [type, category, filteredCategories, setValue]);

  const onSubmit = (data) => {
    hasShownSuccessToast.current = false;

    const formData = {
      ...data,
      amount: parseFloat(data.amount),
      accountId: data.accountId || defaultAccountId,
      recurringInterval: data.isRecurring ? data.recurringInterval : null,
    };

    if (editMode) {
      transactionFn(editId, formData);
    } else {
      transactionFn(formData);
    }
  };

  const handleScanComplete = async (scannedData) => {
    if (!scannedData) return;

    hasShownSuccessToast.current = false;

    const expenseCategories = categories.filter((c) => c.type === "EXPENSE");

    const safeCategory = expenseCategories.some(
      (cat) => cat.id === scannedData.category
    )
      ? scannedData.category
      : "";

    setValue("type", "EXPENSE", {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("amount", scannedData.amount?.toString() || "0", {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue(
      "date",
      scannedData.date ? new Date(scannedData.date) : new Date(),
      {
        shouldValidate: true,
        shouldDirty: true,
      }
    );
    setValue(
      "description",
      scannedData.merchantName || scannedData.description || "",
      {
        shouldValidate: true,
        shouldDirty: true,
      }
    );
    setValue("category", safeCategory, {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("isRecurring", false, {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("recurringInterval", "", {
      shouldValidate: true,
      shouldDirty: true,
    });

    const formData = {
      type: "EXPENSE",
      amount: Number(scannedData.amount ?? 0),
      description: scannedData.merchantName || scannedData.description || "",
      accountId: getValues("accountId") || defaultAccountId,
      date: scannedData.date ? new Date(scannedData.date) : new Date(),
      isRecurring: false,
      recurringInterval: null,
      category: safeCategory,
    };

    await transactionFn(formData);
  };

  useEffect(() => {
    if (
      transactionResult?.success &&
      !transactionLoading &&
      !hasShownSuccessToast.current
    ) {
      hasShownSuccessToast.current = true;

      toast.success(
        editMode
          ? "Transaction updated successfully"
          : "Transaction created successfully"
      );

      reset({
        type: "EXPENSE",
        amount: "",
        description: "",
        accountId: defaultAccountId,
        date: new Date(),
        isRecurring: false,
        category: "",
        recurringInterval: "",
      });

      router.push(`/account/${transactionResult.data.accountId}`);
    }
  }, [
    transactionResult,
    transactionLoading,
    editMode,
    reset,
    router,
    defaultAccountId,
  ]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {!editMode && <ReceiptScanner onScanComplete={handleScanComplete} />}

      <div className="space-y-2">
        <label className="text-sm font-medium">Type</label>
        <NativeSelect
          value={type || ""}
          onChange={(v) =>
            setValue("type", v, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
          placeholder="Select type"
        >
          <option value="EXPENSE">Expense</option>
          <option value="INCOME">Income</option>
        </NativeSelect>
        {errors.type && (
          <p className="text-sm text-red-500">{errors.type.message}</p>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium">Amount</label>
          <Input
            type="number"
            step="0.01"
            placeholder="0.00"
            {...register("amount")}
          />
          {errors.amount && (
            <p className="text-sm text-red-500">{errors.amount.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Account</label>
          <div className="space-y-2">
            <NativeSelect
              value={accountId || ""}
              onChange={(v) =>
                setValue("accountId", v, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              placeholder="Select account"
            >
              {accounts.map((ac) => (
                <option key={ac.id} value={ac.id}>
                  {ac.name} (${parseFloat(ac.balance).toFixed(2)})
                </option>
              ))}
            </NativeSelect>

            <CreateAccountDrawer>
              <Button variant="outline" type="button" className="w-full">
                Create Account
              </Button>
            </CreateAccountDrawer>
          </div>
          {errors.accountId && (
            <p className="text-sm text-red-500">{errors.accountId.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Category</label>
        <NativeSelect
          value={category || ""}
          onChange={(v) =>
            setValue("category", v, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
          placeholder="Select category"
        >
          {filteredCategories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </NativeSelect>
        {errors.category && (
          <p className="text-sm text-red-500">{errors.category.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Date</label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              type="button"
              className={cn(
                "w-full pl-3 text-left font-normal",
                !date && "text-muted-foreground"
              )}
            >
              {date ? format(date, "PPP") : <span>Pick a date</span>}
              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(d) =>
                d &&
                setValue("date", d, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              disabled={(d) => d > new Date() || d < new Date("1900-01-01")}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        {errors.date && (
          <p className="text-sm text-red-500">{errors.date.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Description</label>
        <Input placeholder="Enter description" {...register("description")} />
        {errors.description && (
          <p className="text-sm text-red-500">{errors.description.message}</p>
        )}
      </div>

      <div className="flex justify-between items-center border rounded-lg p-4">
        <div>
          <label htmlFor="isRecurring" className="text-sm font-medium">
            Recurring Transaction
          </label>
          <p className="text-xs text-muted-foreground">
            Set up a recurring schedule
          </p>
        </div>
        <input
          id="isRecurring"
          type="checkbox"
          checked={!!isRecurring}
          onChange={(e) =>
            setValue("isRecurring", e.target.checked, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
          className="h-4 w-4 rounded border border-input"
        />
      </div>

      {isRecurring && (
        <div className="space-y-2">
          <label className="text-sm font-medium">Recurring Interval</label>
          <NativeSelect
            value={recurringInterval || ""}
            onChange={(v) =>
              setValue("recurringInterval", v, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            placeholder="Select interval"
          >
            <option value="DAILY">Daily</option>
            <option value="WEEKLY">Weekly</option>
            <option value="MONTHLY">Monthly</option>
            <option value="YEARLY">Yearly</option>
          </NativeSelect>
          {errors.recurringInterval && (
            <p className="text-sm text-red-500">
              {errors.recurringInterval.message}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
        <Button
          type="button"
          variant="outline"
          className="w-[80%]"
          onClick={() => router.back()}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          className="w-[80%]"
          disabled={transactionLoading}
        >
          {transactionLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {editMode ? "Updating..." : "Creating..."}
            </>
          ) : editMode ? (
            "Update Transaction"
          ) : (
            "Create Transaction"
          )}
        </Button>
      </div>
    </form>
  );
}

export default AddTransactionForm;