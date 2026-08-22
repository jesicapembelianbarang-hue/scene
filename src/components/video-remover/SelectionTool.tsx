"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MousePointer, Brush, Eraser, Undo, Redo, Trash2 } from "lucide-react";

export function SelectionTool() {
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled>
            <MousePointer className="w-4 h-4 mr-1" />
            Select Area
          </Button>
          <Button variant="outline" size="sm" disabled>
            <Brush className="w-4 h-4 mr-1" />
            Brush
          </Button>
          <Button variant="outline" size="sm" disabled>
            <Eraser className="w-4 h-4 mr-1" />
            Eraser
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button variant="ghost" size="sm" disabled>
            <Undo className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" disabled>
            <Redo className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" disabled>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
