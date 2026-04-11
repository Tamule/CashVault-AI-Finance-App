"use client";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { accountSchema } from "@/app/lib/schema";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Switch } from "./ui/switch";
import { Button } from "./ui/button";
import useFetch from "@/hooks/use-fetch";
import { createAccount } from "@/actions/dashboard";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";



const CreateAccountDrawer = ({ children }) => {
   const [open , setOpen] = useState(false);

  const { register, handleSubmit, formState:{errors}, setValue, watch, reset } = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: {
        name: "",
        type: "CURRENT",
        balance: "",
        isDefault: false,
    },
   });

 
  const {
     data:newAccount, 
    error, 
    fn: createAccountFn, 
    loading:createAccountLoading }= useFetch(createAccount);

     const  onSubmit= async(data)=> {
    await createAccountFn(data);
   }


useEffect(() => {
   if (newAccount && !createAccountLoading) {
    toast.success("Account created successfully");
    reset();
    setOpen(false);
   }
}, [createAccountLoading, newAccount])


useEffect(() => {
    if (error) {
        toast.error(error.message || "Failed to create account");
    }
}, [error]);



  
  return (
<Drawer open={open} onOpenChange={setOpen}>
  <DrawerTrigger asChild>{children}</DrawerTrigger>
  <DrawerContent>
    <DrawerHeader>
      <DrawerTitle>Create New Account</DrawerTitle>
      <DrawerDescription>Fill out the form to create a new account.</DrawerDescription>
    </DrawerHeader>
    <div className="px-4 pb-4">
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium">Account Name</label>
                <Input  id="name" placeholder="e.g., Main Checking"
                {...register("name")}/>
                {errors.name && (
                    <p className="text-sm text-red-500">{errors.name.message}</p>
                )}
            </div>

             <div className="space-y-2">
                <label htmlFor="type" className="text-sm font-medium">Account Type</label>
                 <select
                 id="type"
                 value={watch("type") || "CURRENT"}
                 onChange={(e) =>
                 setValue("type", e.target.value, {
                 shouldDirty: true,
                 shouldValidate: true,
                 })
                 }
                 className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                <option value="CURRENT">Current</option>
                <option value="SAVINGS">Savings</option>
                </select>
                {errors.type && (
                    <p className="text-sm text-red-500">{errors.type.message}</p>
                )}
            </div>
             <div className="space-y-2">
                <label htmlFor="balance" className="text-sm font-medium">Initial Balance</label>
                <Input  id="balance"  type="number" step="0.01"placeholder="0.00"
                {...register("balance")}/>
                {errors.balance && (
                    <p className="text-sm text-red-500">{errors.balance.message}</p>
                )}
            </div>

             <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                      <label htmlFor="isDefault"
                      className="text-sm font-medium cursor-pointer"
                      >Set as Default
                      </label>
                      <p className="text-sm text-muted-foreground">
                        This account will be selected by default for transactions 
                      </p>
                </div> 
                 <input
                 id="isDefault"
                 type="checkbox"
                 checked={!!watch("isDefault")}
                 onChange={(e) =>
                 setValue("isDefault", e.target.checked, {
                 shouldDirty: true,
                 shouldValidate: true,
                 })
                 }
                 className="h-4 w-4 rounded border border-input"
                 />
            </div>

            <div className="flex gap-4 pt-4">
                <DrawerClose asChild>
                    <Button type="button" variant="outline" className="flex-1">Cancel</Button>
                    </DrawerClose>
                    <Button type="submit" className="flex-1" disabled={createAccountLoading}>
                    {createAccountLoading ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                    Creating your account... </> ) : ("Create Account")} </Button>
                
            </div>
        </form>
    </div>
  </DrawerContent>
</Drawer>
  );
};

export default CreateAccountDrawer;