package migrations

import "embed"

// FS holds all SQL migrations, embedded into the binary so serverless
// deployments don't depend on files being present on disk.
//
//go:embed *.sql
var FS embed.FS
