import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bug as BugType, currentUser } from "@/types";
import { DataTable } from "@/components/ui/data-table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, ExternalLink, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface BugListProps {
  bugs: BugType[];
  title?: string;
  description?: string;
  showAddButton?: boolean;
  limitRows?: number;
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

const BugList = ({
  bugs,
  title = "All Bugs",
  description,
  showAddButton = true,
  limitRows,
}: BugListProps) => {
  const navigate = useNavigate();
  const [displayBugs, setDisplayBugs] = useState(
    limitRows ? bugs.slice(0, limitRows) : bugs
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-status-open text-white";
      case "in-progress":
        return "bg-status-in-progress text-white";
      case "in-review":
        return "bg-status-in-review text-white";
      case "resolved":
        return "bg-status-resolved text-white";
      case "closed":
        return "bg-status-closed text-white";
      case "reopened":
        return "bg-status-reopened text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "low":
        return "bg-priority-low text-white";
      case "medium":
        return "bg-priority-medium text-white";
      case "high":
        return "bg-priority-high text-white";
      case "critical":
        return "bg-priority-critical text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const columns = [
    {
      header: "ID",
      accessorKey: "id",
    },
    {
      header: "Title",
      accessorKey: "title",
      cell: (row: BugType) => (
        <Button
          variant="link"
          className="p-0 h-auto font-normal text-left"
          onClick={() => navigate(`/bugs/${row.id}`)}
        >
          {row.title}
        </Button>
      ),
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: (row: BugType) => (
        <Badge className={`bug-status-badge ${getStatusColor(row.status)}`}>
          {row.status.replace("-", " ")}
        </Badge>
      ),
    },
    {
      header: "Priority",
      accessorKey: "priority",
      cell: (row: BugType) => (
        <Badge className={`bug-priority-badge ${getPriorityColor(row.priority)}`}>
          {row.priority}
        </Badge>
      ),
    },
    {
      header: "Project",
      accessorKey: "project.name",
      cell: (row: BugType) => row.project?.name || "—",
    },
    {
      header: "Reporter",
      accessorKey: "reporter.name",
      cell: (row: BugType) => row.reporter?.name || "—",
    },
    {
      header: "Created",
      accessorKey: "createdAt",
      cell: (row: BugType) => formatDate(row.createdAt),
    },
    {
      header: "",
      accessorKey: "actions",
      enableSorting: false,
      cell: (row: BugType) => (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/bugs/${row.id}`)}>
                View Details
              </DropdownMenuItem>
              {(currentUser.role === "admin" ||
                currentUser.role === "lead" ||
                currentUser.id === row.assigneeId) && (
                <>
                  <DropdownMenuItem>Edit</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {!row.assigneeId && (
                    <DropdownMenuItem>Assign to me</DropdownMenuItem>
                  )}
                  <DropdownMenuItem>Change Status</DropdownMenuItem>
                </>
              )}
              {(currentUser.role === "admin" ||
                currentUser.id === row.reporterId) && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive">
                    Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const handleAddBug = () => {
    navigate("/report-bug");
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {showAddButton && (
          <Button onClick={handleAddBug}>
            <Plus className="mr-2 h-4 w-4" /> Report Bug
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {bugs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No bugs found.</p>
            {showAddButton && (
              <Button variant="outline" onClick={handleAddBug} className="mt-4">
                <Plus className="mr-2 h-4 w-4" /> Report a bug
              </Button>
            )}
          </div>
        ) : (
          <>
            <DataTable data={displayBugs} columns={columns} />
            {limitRows && bugs.length > limitRows && (
              <div className="mt-4 flex justify-center">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate("/bugs")}
                >
                  View All Bugs <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default BugList;
