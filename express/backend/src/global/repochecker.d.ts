// response of POST /api/repochecker/
export interface CheckJobCreated {
	jobId: string;
}

// response of GET /api/repochecker/:jobId
export interface PendingCheckJob {
	status: "queued" | "running";
}
export interface FinishedCheckJob {
	status: "done";
	/** Status code and body of the repochecker, not of the poll request. */
	statusCode: number;
	result: string;
}
export type CheckJobState = PendingCheckJob | FinishedCheckJob;
