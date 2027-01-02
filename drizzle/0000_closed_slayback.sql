CREATE TABLE `ledger` (
	`owner` text NOT NULL,
	`run` integer NOT NULL,
	`rev` integer NOT NULL,
	`data` text NOT NULL,
	`kind` text NOT NULL,
	PRIMARY KEY(`owner`, `run`, `rev`)
);
--> statement-breakpoint
CREATE TABLE `runs` (
	`owner` text NOT NULL,
	`run` integer NOT NULL,
	`rev` integer NOT NULL,
	`data` text NOT NULL,
	PRIMARY KEY(`owner`, `run`)
);
