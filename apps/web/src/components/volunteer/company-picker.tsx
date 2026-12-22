"use client";

import { useMemo, useState } from "react";
import { Search, Check, Building2, ArrowRight } from "lucide-react";

import {
  Card,
  CardContent,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

export interface Organisation {
  id: string;
  name: string;
  description: string;
  logo?: string;
}

interface CompanyPickerProps {
  organisations: Organisation[];
  onContinue: (organisation: Organisation) => void;
}

export default function CompanyPicker({
  organisations,
  onContinue,
}: CompanyPickerProps) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filteredOrganisations = useMemo(() => {
    return organisations.filter((organisation) =>
      organisation.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [organisations, search]);

  const selectedOrganisation = organisations.find(
    (organisation) => organisation.id === selectedId
  );

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10">

      {/* Heading */}
      <div className="mb-8 text-center">

        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100">
          <Building2 className="h-7 w-7 text-sky-700" />
        </div>

        <h1 className="text-3xl font-bold text-[#0f2a43]">
          Choose Your Organisation
        </h1>

        <p className="mt-2 text-sm text-[#335577]">
          Select the organisation you want to join as a volunteer.
        </p>

      </div>

      {/* Search */}
      <div className="relative mb-8">

        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

        <input
          type="text"
          placeholder="Search organisations..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-12 w-full rounded-xl border border-[#bae6fd] bg-white pl-12 pr-4 text-sm text-[#0f2a43] outline-none transition focus:border-[#0369a1] focus:ring-2 focus:ring-sky-100"
        />

      </div>

      {/* Organisation Cards */}
      {filteredOrganisations.length > 0 ? (

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {filteredOrganisations.map((organisation) => {

            const isSelected = selectedId === organisation.id;

            return (

              <Card
                key={organisation.id}
                onClick={() => setSelectedId(organisation.id)}
                className={`cursor-pointer ${
                  isSelected
                    ? "border-2 border-[#0369a1] bg-sky-50 shadow-md"
                    : "hover:border-[#7dd3fc] hover:shadow-md"
                }`}
              >

                <CardContent className="p-5">

                  <div className="mb-4 flex items-center justify-between">

                    <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-sky-100">

                      {organisation.logo ? (
                        <img
                          src={organisation.logo}
                          alt={`${organisation.name} logo`}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Building2 className="h-7 w-7 text-sky-700" />
                      )}

                    </div>

                    {isSelected && (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0369a1] text-white">
                        <Check className="h-4 w-4" />
                      </div>
                    )}

                  </div>

                  <CardTitle className="mb-2 text-lg">
                    {organisation.name}
                  </CardTitle>

                  <CardDescription>
                    {organisation.description}
                  </CardDescription>

                  <div className="mt-5">

                    <Button
                      type="button"
                      variant={isSelected ? "default" : "outline"}
                      className="w-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(organisation.id);
                      }}
                    >
                      {isSelected ? "Selected" : "Select Organisation"}
                    </Button>

                  </div>

                </CardContent>

              </Card>

            );

          })}

        </div>

      ) : (

        <div className="rounded-xl border border-dashed border-[#bae6fd] py-12 text-center">

          <Building2 className="mx-auto mb-3 h-10 w-10 text-slate-400" />

          <p className="font-semibold text-[#0f2a43]">
  {organisations.length === 0
    ? "No verified organisations available"
    : "No organisations found"}
</p>

<p className="mt-1 text-sm text-[#335577]">
  {organisations.length === 0
    ? "Please check back later for available organisations."
    : "Try searching with another name."}
</p>

        </div>

      )}

      {/* Continue Button */}
      <div className="mt-8 flex justify-end">

        <Button
          size="lg"
          disabled={!selectedOrganisation}
          onClick={() => {
            if (selectedOrganisation) {
              onContinue(selectedOrganisation);
            }
          }}
        >
          Continue
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>

      </div>

    </section>
  );
}