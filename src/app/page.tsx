"use client"
import Link from "next/link";

import { SetupStatus } from "~/components/setup-status";
import { UsersOverview } from "~/components/users-overview";
import { buttonVariants } from "~/components/ui/button";

import { useEffect, useRef, useState } from "react";

import { useVirtualizer } from "@tanstack/react-virtual";
import { set } from "zod/v4";

type Inventory = {
  itemId: string;
  title: string;
  stockCount: number;
  price: string;
}



export default function HomePage() {
  const [search, setSearch] = useState("");
  const [inventory, setInventory] = useState<Inventory[]>([]);

  const [loading, setLoading] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const pareRef = useRef<HTMLDivElement>(null);

  //debounce logic

  const [debounceSearch, setDebounceSearch] = useState("");
  useEffect(() => {

    const timer = setTimeout(() => {
      setDebounceSearch(search);
    }, 300); //300ms

  }, [search]);

  useEffect(() => {
    setPage(1);
    fetchInventory(1, debounceSearch, true);
  }, [debounceSearch]);

  const fetchInventory = async (pageNumber: number, searchQuery: string, reset = false) => {

    try {
      setLoading(true);
      const response = await fetch(`http://localhost:3000/api/inventory?page=${pageNumber}
        &limit=50&q=${encodeURIComponent(searchQuery)}`);

      const result = await response.json();
      console.log(result);

      setTotalPages(result.pagination.totalPages);
      if (reset) {
        setInventory(result.data);
      }
      else {
        setInventory((prev) => [...prev, ...result.data]);
      }

    }
    catch (error: any) {
      alert("something went wrong ");
      console.log(error);

    }
    finally {
      setLoading(false);

    }

  }

  //virtualization
  const rowVirtualizer = useVirtualizer({
    count: inventory.length,
    getScrollElement: () => pareRef.current,
    estimateSize: () => 90,
    overscan: 10
  });


  //purchase logic
  const [selectedItem, setSelectedItem] = useState<Inventory>();

  const [purshaseLoading, setPurchaseLoading] = useState(false);

  const userId = "3521ffc1-4f74-4fb4-8846-483f461afd7b"

  //purchase handler
  const handlePurchase = async () => {
    if (!selectedItem) {
      alert("Please select an inventory item");
      return;
    }

    try {
      setPurchaseLoading(true);

      const response = await fetch("http://localhost:3000/api/inventory",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            itemId: selectedItem.itemId
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result?.message ?? "Purchase failed");
      }

      alert("Purchase successful");
      fetchInventory(1, debounceSearch, true);
    }
    catch (error: any) {
      alert(error instanceof Error ? error.message : "Purchase Failed")
    }
    finally {
      setPurchaseLoading(false);
    }
  }

  return (
    <main className="bg-slate-100 text-slate-900 font-sans h-screen flex flex-col">
      {/* header part */}
      <div className="bg-white h-16 border-b border-slate-200 flex items-center px-6 flex-shrink-0">
        <div className="font-bold text-lg mr-10">SaaS Inventory</div>
        <div className="flex-1 max-w-xl mx-auto relative">
          <input
            type="text"
            className="search-input w-full py-2.5 px-10 border border-slate-200 rounded-md text-sm"
            placeholder="Search Inventory"
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="absolute right-3 top-2.5 hidden">⏳</span>
        </div>
        <div className="ml-auto text-sm font-medium">Urjit Rajgor</div>

      </div>
      {/* 
     <!-- Main Layout Wrapper --> */}
      <div className="flex flex-1 overflow-hidden">

        {/* <!-- Left Section: Filters --> */}
        <aside className="w-64 bg-white border-r border-slate-200 p-5 overflow-y-auto flex-shrink-0">
          {/* <!-- Experience Level --> */}
          <div className="mb-6">
            <div className="font-semibold text-xs text-slate-500 uppercase tracking-wide mb-3">Experience Level</div>
            <label className="flex items-center gap-2 text-sm mb-2 cursor-pointer">
              <input type="checkbox" className="rounded border-slate-300 text-blue-600" /> Senior (5+ Years)
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="rounded border-slate-300 text-blue-600" /> Mid-Level
            </label>
          </div>

          {/* <!-- Primary Skills --> */}
          <div className="mb-6">
            <div className="font-semibold text-xs text-slate-500 uppercase tracking-wide mb-3">Primary Skills</div>
            <label className="flex items-center gap-2 text-sm mb-2 cursor-pointer">
              <input type="checkbox" className="rounded border-slate-300 text-blue-600" /> ReactJS
            </label>
            <label className="flex items-center gap-2 text-sm mb-2 cursor-pointer">
              <input type="checkbox" className="rounded border-slate-300 text-blue-600" /> Node.js
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="rounded border-slate-300 text-blue-600" /> PostgreSQL
            </label>
          </div>
        </aside>

        {/* <!-- Center Section: Main Content --> */}
        <main className="flex-1 p-6 overflow-y-auto bg-slate-100">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold m-0">Available Inventory</h2>
            <span className="text-slate-500 text-sm">Showing 100 results</span>
          </div>

          {/* <!-- Virtualized List Container --> */}
          <div className="flex flex-col gap-3" ref={pareRef}>
            {/* <!-- Example Row --> */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 flex justify-between items-center">
              <div>
                {
                  rowVirtualizer.getVirtualItems()
                    .map((virtualrow) => {
                      const item = inventory[virtualrow.index];
                      if (!item) return null;
                      return (
                        <div key={item.itemId}
                          onClick={() => setSelectedItem(item)}
                          className={`cursor-pointer p-2 rounded ${selectedItem?.itemId === item.itemId ? "bg-blue-100" : ""}`}
                        >
                          <div className="font-semibold">
                            {item.title}
                          </div>
                          <div className="text-sm text-slate-500">
                            stock : {item.stockCount}
                          </div>
                          <div>
                            Price : {item.price}
                          </div>
                        </div>

                      )
                    })
                }
                <div className="font-semibold">Full Stack Engineer</div>
                <div className="text-sm text-slate-500">Skills: MERN, AWS, PostgreSQL</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Candidate ID</div>
                <div className="font-bold">#PG_9921</div>
              </div>
            </div>
            {/* <!-- Developer should implement virtualization to repeat this 10,000 times efficiently --> */}
          </div>
        </main>

        {/* <!-- Right Section: Actions --> */}
        <aside className="w-72 bg-white border-l border-slate-200 p-5 overflow-y-auto flex-shrink-0">
          <div className="font-semibold text-xs text-slate-500 uppercase tracking-wide mb-4">Transaction Details</div>

          <div className="bg-red-100 text-red-500 p-3 rounded-md text-center font-bold mb-4">
            {selectedItem ? `${selectedItem.stockCount} units available` : "select and Inventory Item"}
          </div>

          <p className="text-sm leading-relaxed text-slate-700 mb-4">
            {selectedItem ? `Selected : ${selectedItem.title}` : "No Inventory Selected"}
          </p>

          <button className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white border-none rounded-md font-semibold cursor-pointer transition-colors duration-150"
            onClick={handlePurchase}
            disabled={
              !selectedItem || purshaseLoading
            }
          >
            {purshaseLoading ? "Processing..." : "Process Purchase"}
          </button>

          <div className="mt-5 text-xs text-slate-500">
            *Atomic Transaction Lock active.
          </div>
        </aside>
      </div>




      {/* <div className="container max-w-3xl space-y-6 px-4 py-16">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Practical Round Setup Complete
        </h1>
        <p className="text-muted-foreground">
          This project is configured with T3 (Next.js + TypeScript), Tailwind
          CSS, shadcn/ui, Redux Toolkit, Prisma for PostgreSQL, and raw MongoDB
          driver support.
        </p>
        <UsersOverview />
        <SetupStatus />
        <div className="flex flex-wrap gap-3">
          <Link className={buttonVariants()} href="/api/health" target="_blank">
            Check DB Health API
          </Link>
          <Link
            className={buttonVariants({ variant: "outline" })}
            href="https://create.t3.gg/"
            target="_blank"
          >
            T3 Docs
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            className="hover:bg-muted/50 rounded-xl border p-4"
            href="https://ui.shadcn.com/docs"
            target="_blank"
          >
            <h3 className="text-lg font-semibold">shadcn/ui Docs</h3>
            <p className="text-muted-foreground text-sm">
              Component setup and usage.
            </p>
          </Link>
          <Link
            className="hover:bg-muted/50 rounded-xl border p-4"
            href="https://tailwindcss.com/docs"
            target="_blank"
          >
            <h3 className="text-lg font-semibold">Tailwind CSS Docs</h3>
            <p className="text-muted-foreground text-sm">
              Utility-first styling reference.
            </p>
          </Link>
        </div>
      </div> */}
    </main>
  );
}
