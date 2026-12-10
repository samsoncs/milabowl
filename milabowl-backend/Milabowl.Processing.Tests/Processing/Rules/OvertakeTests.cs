using Milabowl.Processing.DataImport.Models;
using Milabowl.Processing.Processing.Rules;
using Milabowl.Processing.Tests.Utils;
using Shouldly;

namespace Milabowl.Processing.Tests.Processing.Rules;

public class OvertakeTests : MilaRuleTest<Overtake>
{
    private static ManagerGameWeekState Manager(
        int previousTotal,
        int currentTotal,
        int gameWeek = 10,
        bool isFinished = true,
        params IList<ManagerGameWeekState> opponents
    )
    {
        var previous = new ManagerGameWeekStateBuilder()
            .WithEvent(new Event(gameWeek - 1, "", true))
            .WithCumulativeFplScore(previousTotal)
            .Build();

        return new ManagerGameWeekStateBuilder()
            .WithEvent(new Event(gameWeek, "", isFinished))
            .WithCumulativeFplScore(currentTotal)
            .WithPreviousGameWeek(previous)
            .WithOpponents(opponents)
            .Build();
    }

    [Fact]
    public void Should_award_points_per_overtaken_manager_scaled_by_game_week()
    {
        var first = Manager(110, 115);
        var second = Manager(105, 112);
        var state = Manager(100, 120, 10, true, first, second);

        var result = Rule.Calculate(state);

        result.Points.ShouldBe(4.0m);
    }

    [Fact]
    public void Should_scale_with_game_week()
    {
        var opponent = Manager(110, 115, 38);
        var state = Manager(100, 120, 38, true, opponent);

        var result = Rule.Calculate(state);

        result.Points.ShouldBe(7.6m);
    }

    [Fact]
    public void Should_not_count_managers_that_were_already_behind()
    {
        var opponent = Manager(90, 95);
        var state = Manager(100, 120, 10, true, opponent);

        var result = Rule.Calculate(state);

        result.Points.ShouldBe(0);
    }

    [Fact]
    public void Should_not_count_managers_that_are_still_ahead()
    {
        var opponent = Manager(110, 130);
        var state = Manager(100, 120, 10, true, opponent);

        var result = Rule.Calculate(state);

        result.Points.ShouldBe(0);
    }

    [Fact]
    public void Should_not_count_a_manager_that_ends_level()
    {
        var opponent = Manager(110, 120);
        var state = Manager(100, 120, 10, true, opponent);

        var result = Rule.Calculate(state);

        result.Points.ShouldBe(0);
    }

    [Fact]
    public void Should_not_count_a_manager_that_started_level()
    {
        var opponent = Manager(100, 110);
        var state = Manager(100, 120, 10, true, opponent);

        var result = Rule.Calculate(state);

        result.Points.ShouldBe(0);
    }

    [Fact]
    public void Should_award_nothing_when_game_week_is_not_finished()
    {
        var opponent = Manager(110, 115, 10, false);
        var state = Manager(100, 120, 10, false, opponent);

        var result = Rule.Calculate(state);

        result.Points.ShouldBe(0);
    }

    [Fact]
    public void Should_award_nothing_in_the_first_game_week()
    {
        var opponent = new ManagerGameWeekStateBuilder()
            .WithEvent(new Event(1, "", true))
            .WithCumulativeFplScore(50)
            .Build();
        var state = new ManagerGameWeekStateBuilder()
            .WithEvent(new Event(1, "", true))
            .WithCumulativeFplScore(80)
            .WithOpponents(opponent)
            .Build();

        var result = Rule.Calculate(state);

        result.Points.ShouldBe(0);
    }

    [Fact]
    public void Should_name_the_overtaken_managers_in_the_reasoning()
    {
        var opponent = Manager(110, 115);
        var state = Manager(100, 120, 10, true, opponent);

        var result = Rule.Calculate(state);

        result.Reasoning.ShouldBe($"Overtook {opponent.User.TeamName}.");
    }
}
