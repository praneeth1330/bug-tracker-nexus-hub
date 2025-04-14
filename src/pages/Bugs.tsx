
import { useState } from "react";
import BugList from "@/components/bugs/BugList";
import { mockBugs } from "@/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Bugs = () => {
  return (
    <div>
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="mb-4 w-full md:w-auto">
          <TabsTrigger value="all">All Bugs</TabsTrigger>
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="in-progress">In Progress</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
          <TabsTrigger value="closed">Closed</TabsTrigger>
        </TabsList>
        <TabsContent value="all">
          <BugList bugs={mockBugs} />
        </TabsContent>
        <TabsContent value="open">
          <BugList bugs={mockBugs.filter((bug) => bug.status === "open")} />
        </TabsContent>
        <TabsContent value="in-progress">
          <BugList bugs={mockBugs.filter((bug) => bug.status === "in-progress")} />
        </TabsContent>
        <TabsContent value="resolved">
          <BugList bugs={mockBugs.filter((bug) => bug.status === "resolved")} />
        </TabsContent>
        <TabsContent value="closed">
          <BugList bugs={mockBugs.filter((bug) => bug.status === "closed")} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Bugs;
