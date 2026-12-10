using Milabowl.Processing.DataImport.Models;

namespace Milabowl.Processing.Processing.Rules;

public class Overtake : MilaRule
{
    private const decimal PointsPerGameWeekPerOvertake = 0.2m;

    protected override string ShortName => "OvTk";
    protected override string Description =>
        "Receive 0.2 points multiplied by the game week number for each manager you overtake in the Milabowl league standings. Only counted when the game week is fully finished.";

    protected override RulePoints CalculatePoints(ManagerGameWeekState userGameWeek)
    {
        if (!userGameWeek.Event.IsFinished || userGameWeek.PreviousGameWeek is null)
        {
            return new RulePoints(0, null);
        }

        var previousScore = userGameWeek.PreviousGameWeek.CumulativeFplScore;
        var currentScore = userGameWeek.CumulativeFplScore;

        var overtaken = userGameWeek
            .Opponents.Where(o => o.PreviousGameWeek is not null)
            .Where(o =>
                o.PreviousGameWeek!.CumulativeFplScore > previousScore
                && o.CumulativeFplScore < currentScore
            )
            .Select(o => o.User.TeamName)
            .ToList();

        var points = overtaken.Count * PointsPerGameWeekPerOvertake * userGameWeek.Event.GameWeek;

        return new RulePoints(
            points,
            overtaken.Count == 0 ? null : $"Overtook {string.Join(", ", overtaken)}."
        );
    }
}
