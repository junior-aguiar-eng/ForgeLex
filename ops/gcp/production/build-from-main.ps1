#Requires -Version 7.0
<#
.SYNOPSIS
  Gera só a imagem do SHA atual de origin/main, sem criar revisão nem trocar tráfego (ex.: para migrate-production.ps1).

.DESCRIPTION
  Como o deploy-from-main.ps1, herda do último build bem-sucedido da produção todas as substituições (Supabase, flags
  de interface, tema, modelo público, domínio) e troca só o SHA. O build gerado aqui vira o "último bem-sucedido" que o
  próximo deploy copia; por isso ele não pode sair com os padrões do cloudbuild.yaml (tema clássico, flags desligadas).
  Os parâmetros abaixo são trocas explícitas e opcionais: só mudam o que for informado.
#>
param(
  [string]$ProjectId = 'project-bbbe1209-c295-4720-867',
  [string]$ImageUri = 'southamerica-east1-docker.pkg.dev/project-bbbe1209-c295-4720-867/forgelex-prod/forgelex-api',
  # Supabase: só para trocar de propósito ou no primeiro build, quando não há build anterior.
  [string]$SupabaseUrl,
  [string]$SupabasePublishableKey,
  [ValidateSet('true', 'false')][string]$SavedResearchEnabled,
  [ValidateSet('true', 'false')][string]$AgenticWorkspaceEnabled,
  [ValidateSet('true', 'false')][string]$CaseWorkspaceEnabled,
  [ValidateSet('true', 'false')][string]$DeskShellEnabled,
  [ValidateSet('true', 'false')][string]$LegalDeskEnabled,
  [ValidateSet('true', 'false')][string]$AttachmentsEnabled,
  [ValidateSet('true', 'false')][string]$MatterChipsEnabled,
  [ValidateSet('true', 'false')][string]$OcrEnabled,
  [ValidateSet('classico', 'gelo')][string]$Theme,
  [ValidateSet('true', 'false')][string]$PublicModelEnabled,
  [string]$PublicOrigin
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'deploy-lib.ps1')
$branch = (git branch --show-current).Trim()
if ($LASTEXITCODE -ne 0 -or $branch -ne 'main') { throw 'O build de produção exige checkout na branch main.' }
if (git status --porcelain) { throw 'O build de produção exige working tree limpo.' }

$sourceSha = (git rev-parse HEAD).Trim()
if ($LASTEXITCODE -ne 0) { throw 'Não foi possível identificar o HEAD.' }
$remoteLine = (git ls-remote origin refs/heads/main).Trim()
if ($LASTEXITCODE -ne 0 -or !$remoteLine) { throw 'Não foi possível confirmar origin/main.' }
$remoteSha = ($remoteLine -split '\s+')[0]
if ($sourceSha -ne $remoteSha) { throw 'HEAD local difere de origin/main.' }

$builds = @(Invoke-GcloudJson -Arguments @('builds', 'list', "--project=$ProjectId", '--filter=status=SUCCESS', '--limit=30', '--sort-by=~createTime'))
$resolved = Resolve-MainBuildSubstitutions -Builds $builds -ImageUri $ImageUri -Sha $sourceSha `
  -SupabaseUrl $SupabaseUrl -SupabasePublishableKey $SupabasePublishableKey -Overrides (ConvertTo-InterfaceOverrides $PSBoundParameters)
$substitutions = $resolved.Substitutions
Write-Output "base=$(if ($resolved.BaseId) { $resolved.BaseId } else { 'nenhuma (primeiro build, tudo explícito)' })"
Format-MaskedSubstitutions $substitutions | ForEach-Object { Write-Output "  $_" }

$build = Invoke-GcloudJson -Arguments @('builds', 'submit', '.', '--config=ops/gcp/production/cloudbuild.yaml', "--project=$ProjectId", "--substitutions=$(ConvertTo-SubstitutionArgument $substitutions)", '--suppress-logs', '--quiet')
$trustedBuild = Get-TrustedBuildOutput -Build $build -ProjectId $ProjectId -ImageUri $ImageUri -ExpectedSubstitutions $substitutions

Write-Output "buildId=$($trustedBuild.Id)"
Write-Output "sourceSha=$sourceSha"
Write-Output "image=$($trustedBuild.Image)"
